import {
  createRemoteJWKSet,
  jwtVerify,
} from "jose";

let cachedIssuer = "";
let cachedKeys:
  | ReturnType<typeof createRemoteJWKSet>
  | undefined;

export async function authorizePublisher(
  request: Request,
): Promise<boolean> {
  const issuer = process.env.UAI_ACCESS_ISSUER;
  const audience = process.env.UAI_ACCESS_AUDIENCE;

  const token = request.headers.get(
    "Cf-Access-Jwt-Assertion",
  );

  if (!issuer || !audience || !token) {
    return false;
  }

  try {
    if (
      !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/
        .test(issuer)
    ) {
      return false;
    }

    if (cachedIssuer !== issuer || !cachedKeys) {
      cachedIssuer = issuer;

      cachedKeys = createRemoteJWKSet(
        new URL(
          "/cdn-cgi/access/certs",
          issuer,
        ),
      );
    }

    await jwtVerify(token, cachedKeys, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iss", "aud", "sub"],
    });

    return true;
  } catch {
    return false;
  }
}
