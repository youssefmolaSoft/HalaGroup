using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Models;
using Booths.Domain.Entities.Identity;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Booths.Infrastructure.Services;

public class TokenService : ITokenService
{
    private readonly BoothsDbContext _dbContext;
    private readonly JwtSettings _jwtSettings;

    public TokenService(BoothsDbContext dbContext, IOptions<JwtSettings> jwtOptions)
    {
        _dbContext = dbContext;
        _jwtSettings = jwtOptions.Value;
    }

    public (string AccessToken, int ExpiresInSeconds) GenerateAccessToken(
        ApplicationUser user,
        IEnumerable<string> roles,
        IEnumerable<string> permissions,
        out string jwtId)
    {
        jwtId = Guid.NewGuid().ToString();
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtSettings.Secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(ClaimTypes.Email, user.Email ?? string.Empty),
            new(ClaimTypes.Name, user.FullName),
            new(JwtRegisteredClaimNames.Jti, jwtId)
        };

        foreach (var role in roles)
        {
            claims.Add(new Claim(ClaimTypes.Role, role));
        }

        foreach (var permission in permissions)
        {
            claims.Add(new Claim("permission", permission));
        }

        var expires = DateTime.UtcNow.AddMinutes(_jwtSettings.AccessTokenExpirationMinutes);

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = expires,
            Issuer = _jwtSettings.Issuer,
            Audience = _jwtSettings.Audience,
            SigningCredentials = credentials
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        var token = tokenHandler.CreateToken(tokenDescriptor);
        var tokenString = tokenHandler.WriteToken(token);

        var expiresInSeconds = (int)(expires - DateTime.UtcNow).TotalSeconds;
        return (tokenString, expiresInSeconds);
    }

    public string GenerateRefreshToken()
    {
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);
        return Convert.ToBase64String(randomBytes);
    }

    public string HashToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(bytes);
    }

    public async Task<RefreshToken> CreateRefreshTokenAsync(
        Guid userId,
        string rawToken,
        string jwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var tokenHash = HashToken(rawToken);
        var now = DateTime.UtcNow;
        var token = new RefreshToken
        {
            UserId = userId,
            TokenHash = tokenHash,
            JwtId = jwtId,
            FamilyId = Guid.NewGuid(),
            CreatedAtUtc = now,
            LastUsedAtUtc = now,
            ExpiresAtUtc = now.AddDays(_jwtSettings.RefreshTokenExpirationDays),
            CreatedByIp = ipAddress,
            UserAgent = userAgent
        };

        _dbContext.RefreshTokens.Add(token);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return token;
    }

    public async Task<RefreshToken?> FindTokenByHashAsync(string tokenHash, CancellationToken cancellationToken = default)
    {
        return await _dbContext.RefreshTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);
    }

    public async Task<RefreshToken> RotateRefreshTokenAsync(
        RefreshToken oldToken,
        string newRawToken,
        string newJwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var newToken = new RefreshToken
        {
            UserId = oldToken.UserId,
            TokenHash = HashToken(newRawToken),
            JwtId = newJwtId,
            FamilyId = oldToken.FamilyId,
            CreatedAtUtc = now,
            LastUsedAtUtc = now,
            ExpiresAtUtc = now.AddDays(_jwtSettings.RefreshTokenExpirationDays),
            CreatedByIp = ipAddress,
            UserAgent = userAgent
        };

        oldToken.RevokedAtUtc = now;
        oldToken.RevocationReason = "Rotated";
        oldToken.ReplacedByToken = newToken;

        _dbContext.RefreshTokens.Add(newToken);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return newToken;
    }

    public async Task RevokeRefreshTokenFamilyAsync(Guid familyId, string reason, CancellationToken cancellationToken = default)
    {
        var tokens = await _dbContext.RefreshTokens
            .Where(t => t.FamilyId == familyId && t.RevokedAtUtc == null)
            .ToListAsync(cancellationToken);

        var utcNow = DateTime.UtcNow;
        foreach (var token in tokens)
        {
            token.RevokedAtUtc = utcNow;
            token.RevocationReason = reason;
        }

        if (tokens.Count > 0)
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task RevokeAllUserTokensAsync(Guid userId, string reason, CancellationToken cancellationToken = default)
    {
        var tokens = await _dbContext.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAtUtc == null)
            .ToListAsync(cancellationToken);

        var utcNow = DateTime.UtcNow;
        foreach (var token in tokens)
        {
            token.RevokedAtUtc = utcNow;
            token.RevocationReason = reason;
        }

        if (tokens.Count > 0)
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task RevokeOtherUserTokensAsync(Guid userId, string? keepJwtId, string reason, CancellationToken cancellationToken = default)
    {
        var query = _dbContext.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAtUtc == null);

        if (!string.IsNullOrEmpty(keepJwtId))
        {
            query = query.Where(t => t.JwtId != keepJwtId);
        }

        var tokens = await query.ToListAsync(cancellationToken);
        var utcNow = DateTime.UtcNow;
        foreach (var token in tokens)
        {
            token.RevokedAtUtc = utcNow;
            token.RevocationReason = reason;
        }

        if (tokens.Count > 0)
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
    }
}
