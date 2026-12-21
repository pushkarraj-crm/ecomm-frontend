import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from '@aws-sdk/client-secrets-manager';

const secretId = 'prigamart/storefront/google-maps';
const secretsManager = new SecretsManagerClient({
  region: 'ap-southeast-2',
  maxAttempts: 1,
});
let secretLookup;
let secretExpiresAt = 0;

function geocodingKey() {
  const localKey = process.env.GOOGLE_MAPS_GEOCODING_KEY?.trim();
  if (localKey || process.env.NODE_ENV !== 'production')
    return Promise.resolve(localKey);

  if (!secretLookup || Date.now() >= secretExpiresAt) {
    secretExpiresAt = Date.now() + 15000;
    secretLookup = secretsManager
      .send(new GetSecretValueCommand({ SecretId: secretId }), {
        abortSignal: AbortSignal.timeout(3000),
      })
      .then(({ SecretString }) => {
        const { GOOGLE_MAPS_GEOCODING_KEY } = JSON.parse(SecretString);
        const key = GOOGLE_MAPS_GEOCODING_KEY?.trim();
        if (key) secretExpiresAt = Date.now() + 300000;
        return key;
      })
      .catch(() => undefined);
  }
  return secretLookup;
}

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function lookupUnavailable(reason) {
  return reply({ message: 'Location lookup is unavailable.', reason }, 502);
}

function providerFailure(data) {
  const detail = typeof data.error_message === 'string' ? data.error_message : '';
  if (/billing/i.test(detail)) return 'billing_required';
  if (/ip address|referer|referrer/i.test(detail)) return 'application_restriction';
  if (/api key is invalid|api key not valid|expired/i.test(detail))
    return 'invalid_key';
  if (/not authorized|not enabled|not been used/i.test(detail))
    return 'api_access_denied';
  if (data.status === 'OVER_QUERY_LIMIT') return 'quota_exceeded';
  if (data.status === 'REQUEST_DENIED') return 'request_denied';
  return 'provider_error';
}

export async function GET() {
  return reply({ enabled: Boolean(await geocodingKey()) });
}

export async function POST(request) {
  const key = await geocodingKey();
  if (!key) return reply({ message: 'Location lookup is unavailable.' }, 503);

  const coordinates = await request.json().catch(() => null);
  const { latitude, longitude } = coordinates ?? {};
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  ) {
    return reply({ message: 'Invalid location.' }, 400);
  }

  const endpoint = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  endpoint.search = new URLSearchParams({
    key,
    latlng: [latitude, longitude].map((value) => value.toFixed(4)).join(','),
  });

  try {
    const response = await fetch(endpoint, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json().catch(() => null);
    if (!data) return lookupUnavailable('provider_response_unavailable');
    if (!response.ok || (data.status !== 'OK' && data.status !== 'ZERO_RESULTS')) {
      return lookupUnavailable(providerFailure(data));
    }

    let detectedCity = '';
    for (const result of data.results ?? []) {
      const components = result.address_components ?? [];
      const country = components.find((part) => part.types.includes('country'));
      const pincode = components.find((part) =>
        part.types.includes('postal_code'),
      )?.long_name;
      if (country?.short_name !== 'IN') continue;
      const city = ['locality', 'postal_town']
        .map((type) => components.find((part) => part.types.includes(type))?.long_name)
        .find(Boolean);
      detectedCity ||= city || '';
      if (/^[1-9][0-9]{5}$/.test(pincode ?? '')) {
        return reply({ pincode, city: city || detectedCity });
      }
    }
    if (detectedCity) return reply({ city: detectedCity });
    return reply({ message: 'No Indian delivery PIN found for this location.' }, 404);
  } catch (error) {
    return lookupUnavailable(
      error?.name === 'TimeoutError' ? 'provider_timeout' : 'provider_connection_error',
    );
  }
}
