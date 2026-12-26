export function createOptionalWebhook<Args extends unknown[], Result extends Response>(
  getSecret: () => string | undefined,
  createHandler: (secret: string) => (...args: Args) => Result | Promise<Result>
) {
  return async (...args: Args): Promise<Response> => {
    const secret = getSecret();

    if (!secret?.trim()) {
      return new Response("Webhook unavailable", {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      });
    }

    return createHandler(secret)(...args);
  };
}
