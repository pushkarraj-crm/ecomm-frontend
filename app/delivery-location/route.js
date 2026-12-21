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
    if (!response.ok) return reply({ message: 'Location lookup is unavailable.' }, 502);

    const data = await response.json();
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return reply({ message: 'Location lookup is unavailable.' }, 502);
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
  } catch {
    return reply({ message: 'Location lookup is unavailable.' }, 502);
  }
}
