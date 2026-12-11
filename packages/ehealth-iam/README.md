# eHealth IAM

A library to give you proper type support for eHealth's quirky OIDC implementation.
Based on the documentation at https://ehealth.fgov.be/ehealthplatform/file/cc73d96153bbd5448a56f19d925d05b1379c7f21/9a7dc4d16e58378f81f999fc3a5333448bcdec8b/iam-mobile-integration-tech-specs-v1-13.pdf

## Usage

This library is essentially just a collection of types. You can do your own thing with them or use the
[decoder](./src/decoders.ts) from this lib.

The built-in decoders validate the correctness of the token and return a union type of an access claims object
or an an error, forcing the consumer to deal with potential errors.

### Some Examples

Simply reading the SSIN of the user:

```ts
const idClaims = decodeIdToken(response.id_token);

if (idClaims instanceof Error) console.error(idClaims);
else console.log(idClaims.ssin);
```

If you're not dealing with profile exchanges or you know you have a main profile's token:

```ts
const accessClaims = decodeAccessToken(response.access_token);

if (accessClaims instanceof Error) console.error(accessClaims);
else console.log('Hello ', accessClaims.userProfile.firstName);
```

When you've exchanged a token, read the profile data of the exchanged person:

```ts
const accessClaims = decodeExchangedAccessToken(response.access_token);

if (accessClaims instanceof Error) console.error(accessClaims);
else
  console.log(
    'children' in accessClaims.userProfile
      ? accessClaims.userProfile.children[0]
      : accessClaims.userProfile.mandators[0],
  );
```

This is properly typed: the compiler knows that if `children` is not present, then `mandators` must be.

When you don't know what kind of access token you're dealing with:

```ts
const accessClaims = decodeAnyAccessToken(response.access_token);

if (accessClaims instanceof Error) console.error(accessClaims);
else if ('children' in accessClaims.userProfile)
  console.log('child profile', accessClaims.userProfile.children[0].ssin);
else if ('mandators' in accessClaims.userProfile)
  console.log('mandate profile', accessClaims.userProfile.mandators[0].ssin);
else console.log('main profile', accessClaims.userProfile.ssin);
```

## Building

Run `nx build ehealth-iam` to build the library.

## Running unit tests

Run `nx test ehealth-iam` to execute the unit tests via [Vitest](https://vitest.dev/).
