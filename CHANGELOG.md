# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-22

### Breaking Changes

- replace cheerio with parse5 (#11) ([cff3bed](https://github.com/MichaelKreil/cheerio_cms/commit/cff3bed6f049a1867f29e46cd1936a5703b16e96))

### Documentation

- correct license name in README ([f603572](https://github.com/MichaelKreil/cheerio_cms/commit/f6035722712f1dba27ae2b9fdb1ac96f591e638a))

### Tests

- record Page output before replacing cheerio (#11) ([627127d](https://github.com/MichaelKreil/cheerio_cms/commit/627127d57daf504e438cf73087b183d6ae47bbc6))

### Chores

- **deps:** update typescript-eslint to version 8.77.0 ([f729019](https://github.com/MichaelKreil/cheerio_cms/commit/f72901960d7d4a25044ef35d847ca3c35e627172))

## [1.1.1] - 2026-12-17

### Bug Fixes

- **deps:** override css-what to ^8.1.0 to resolve audit advisories ([91de72d](https://github.com/MichaelKreil/cheerio_cms/commit/91de72d34d83067dd47ec40b9a3f3f075d104fc6))
- **build:** set rootDir explicitly for TypeScript 6 ([56f8283](https://github.com/MichaelKreil/cheerio_cms/commit/56f8283ffa2e4eda5711ceb55088484b2574c999))

### Chores

- update devDependencies to latest versions ([221136c](https://github.com/MichaelKreil/cheerio_cms/commit/221136c9f1c6ea9bf29c7944549d87c365aee313))
- **deps:** bump the all group across 1 directory with 3 updates ([01f4d75](https://github.com/MichaelKreil/cheerio_cms/commit/01f4d75fbbb1f88c82da50877a51910f87d81775))

## [1.1.0] - 2026-02-18

### Features

- add CI workflow for continuous integration with Node.js versions 20, 22, and 24
- add dependabot configuration for npm and GitHub Actions updates
- add LICENSE file to clarify software usage and rights
- add exports, engines, repository, bugs, homepage, and keywords fields to package.json

### Bug Fixes

- setBaseUrl upgrades head attributes
- update version to 1.0.1 in package.json and package-lock.json
- correct script names in package.json for consistency
- update check script in package.json for consistency

### Documentation

- add dependency graph section to README.md

### Tests

- add mock for fetch in fromURL test case

### Chores

- update dependencies and devDependencies in package.json
- update dependencies and improve upgrade script
- migrate testing framework from Jest to Vitest and update dependencies
- add groups configuration for npm and GitHub Actions in dependabot.yml
- update release and upgrade scripts to use vrt tool
- upgrade vitest to version 4.0.18 in package.json and package-lock.json
- update build script and add documentation generation commands in package.json
- update .gitignore to include docs directory and enhance documentation generation scripts in package.json
- update CI workflow to include permissions and concurrency settings for GitHub Pages deployment
- **deps:** bump the all group across 1 directory with 3 updates
- remove unused CI permissions and concurrency settings; add deploy-docs workflow
- update ESLint config to simplify ignore patterns for coverage, dist, docs, and node_modules

### Other Changes

- initial commit
- add readme

