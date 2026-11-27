import { describe, expect, it } from 'vitest';

import { buildCurl } from '@/shared/lib/curl/buildCurl';
import { parseCurl } from '@/shared/lib/curl/parseCurl';

describe('parseCurl', () => {
  it('reads a command with line continuations, headers and a JSON body', () => {
    const parsed = parseCurl(
      "$ curl -X POST 'https://api.example.com/planets/1/moons?notify=true' \\\r\n  -H 'Authorization: Bearer x' \\\r\n  -H 'Accept: */*' \\\r\n  -d '{\"name\":\"Phobos\"}'",
    );
    expect(parsed).toEqual({
      method: 'POST',
      server: 'https://api.example.com',
      path: '/planets/1/moons',
      query: [{ name: 'notify', value: 'true' }],
      headers: [],
      secured: true,
      contentType: 'application/json',
      body: { name: 'Phobos' },
    });
  });

  it('keeps Persian text and the spaces inside it', () => {
    const parsed = parseCurl(
      "curl --location   'https://api.example.ir/فروشگاه‌ها/12?دسته=لوازم خانگی' \\\n    --header 'X-Branch: شعبه مرکزی' \\\n    --data-raw '{ \"نام\": \"چای  ساز\" }'",
    );
    expect(parsed.path).toBe('/فروشگاه‌ها/12');
    expect(parsed.query).toEqual([{ name: 'دسته', value: 'لوازم خانگی' }]);
    expect(parsed.headers).toEqual([{ name: 'X-Branch', value: 'شعبه مرکزی' }]);
    expect(parsed.body).toEqual({ نام: 'چای  ساز' });
  });

  it('accepts the QUERY method and attached flags', () => {
    expect(parseCurl('curl -XQUERY https://a.example/search --data={"a":1}').method).toBe('QUERY');
  });

  it('reads ANSI-C quoting and form fields', () => {
    expect(
      parseCurl('curl https://a.example --data-raw $\'{"a":"it\\\'s \\u00e9"}\'').body,
    ).toEqual({ a: "it's é" });
    expect(parseCurl('curl https://a.example -F file=@a.png -F "note=hi there"')).toMatchObject({
      method: 'POST',
      contentType: 'multipart/form-data',
      body: { file: '@a.png', note: 'hi there' },
    });
  });

  it('turns -G data into the query string', () => {
    expect(parseCurl('curl -G https://a.example -d limit=2')).toMatchObject({
      method: 'GET',
      query: [{ name: 'limit', value: '2' }],
      body: null,
    });
  });

  it('explains what is wrong', () => {
    expect(() => parseCurl('wget https://a.example')).toThrow('starts with "curl"');
    expect(() => parseCurl('curl -v')).toThrow('no URL');
    expect(() => parseCurl("curl 'https://a.example")).toThrow('never closed');
  });
});

describe('buildCurl', () => {
  it('survives a round trip with quotes and Persian text', () => {
    const request = {
      method: 'PUT',
      server: 'https://api.example.com/',
      path: '/کاربران/42',
      query: [{ name: 'q', value: "it's" }],
      headers: [{ name: 'X-Note', value: 'سلام' }],
      contentType: 'application/json',
      body: { name: "O'Neil" },
    };
    expect(parseCurl(buildCurl(request))).toMatchObject({
      method: 'PUT',
      path: '/کاربران/42',
      query: request.query,
      headers: request.headers,
      body: request.body,
    });
  });
});
