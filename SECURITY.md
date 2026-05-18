# Security Policy

## Supported Versions

Security fixes are handled on the latest released version.

## Reporting a Vulnerability

Please do not open a public issue for a security vulnerability.

Send a private report to the maintainer with:

- a short summary,
- reproduction steps,
- affected version or commit,
- impact,
- any suggested fix.

If this folder is moved into its own GitHub repository, enable GitHub private vulnerability reporting and link it here.

## Scope

This project is a browser-side rendering library. Security issues are usually expected to involve:

- unsafe handling of untrusted image data,
- dependency or build-chain vulnerabilities,
- examples that encourage leaking private files or credentials.

Do not commit `.env` files, access keys, tokens, or production URLs with secrets.
