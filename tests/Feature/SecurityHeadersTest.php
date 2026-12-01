<?php

it('adds an HSTS policy to application responses', function () {
    $response = $this->get('/');

    $response->assertHeader('Strict-Transport-Security', 'max-age=31536000');
});

it('marks the session cookie as secure by default', function () {
    $response = $this->get('/');
    $sessionCookie = collect($response->baseResponse->headers->getCookies())
        ->first(fn ($cookie) => $cookie->getName() === config('session.cookie'));

    expect($sessionCookie)->not->toBeNull();
    expect($sessionCookie->isSecure())->toBeTrue();
});
