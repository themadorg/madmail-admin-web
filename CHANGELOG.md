## [1.35.1](https://github.com/themadorg/madmail-admin-web/compare/v1.35.0...v1.35.1) (2026-12-06)


### Bug Fixes

* **login:** add protocol selector and auto-normalize admin API URL ([24d4801](https://github.com/themadorg/madmail-admin-web/commit/24d480171f6f2b99b6646fc7d78e3d880552fc2a))

# [1.35.0](https://github.com/themadorg/madmail-admin-web/compare/v1.34.0...v1.35.0) (2026-12-02)


### Bug Fixes

* **accounts:** keep local tags across URL changes ([66ad220](https://github.com/themadorg/madmail-admin-web/commit/66ad220bb740085865680934f8f799ce7aedb04d))
* **admin:** respect deployment-protected configuration settings ([26d957e](https://github.com/themadorg/madmail-admin-web/commit/26d957e6ec310b3da53fd7f0355ebdb6eab3953b))
* follow an admin API path change without dropping the session ([828719f](https://github.com/themadorg/madmail-admin-web/commit/828719f86f8126af989e8fd393d6d8002763e543))
* keep the admin API origin behind a reverse proxy ([2678fcf](https://github.com/themadorg/madmail-admin-web/commit/2678fcfc4630f23af3329e90618ec8ab0d0751ce)), closes [#11](https://github.com/themadorg/madmail-admin-web/issues/11)


### Features

* add admin-only account tags in local storage ([53d88d4](https://github.com/themadorg/madmail-admin-web/commit/53d88d471378d5c7940f8584b51d68af953ef488))
* **services:** add operator webhook settings and test delivery ([2fdb6fe](https://github.com/themadorg/madmail-admin-web/commit/2fdb6fefe51545b737ed4a8e3db123b21f3f3d8f))
* **services:** add WebSocket mail bridge controls ([733ab80](https://github.com/themadorg/madmail-admin-web/commit/733ab80c0a54b6d539fc348029e5ef73d488fcae))

# [1.34.0](https://github.com/themadorg/madmail-admin-web/compare/v1.33.0...v1.34.0) (2026-09-24)


### Features

* **services:** add shared-port IMAP/SMTP toggles ([e062f88](https://github.com/themadorg/madmail-admin-web/commit/e062f88acf46035e90beaf8c99caaa4e0f79b8ec))

# [1.33.0](https://github.com/themadorg/madmail-admin-web/compare/v1.32.0...v1.33.0) (2026-08-25)


### Features

* **dkim:** add Check DNS and stop minting keys on global refresh ([1a4ce6b](https://github.com/themadorg/madmail-admin-web/commit/1a4ce6b7d73d8cfff2e478460a9c68c93387cb75))

# [1.32.0](https://github.com/themadorg/madmail-admin-web/compare/v1.31.0...v1.32.0) (2026-08-19)


### Features

* add DKIM management interface and related functionality ([b7c6760](https://github.com/themadorg/madmail-admin-web/commit/b7c676060c3b503d9a552c6627a164a7e31a4f4b))

# [1.31.0](https://github.com/themadorg/madmail-admin-web/compare/v1.30.0...v1.31.0) (2026-07-08)


### Features

* browser access toggle with enable/disable and legacy fallback ([a3fabc7](https://github.com/themadorg/madmail-admin-web/commit/a3fabc7fb0b78f892505ad5239672572d1408de6))

# [1.30.0](https://github.com/themadorg/madmail-admin-web/compare/v1.29.0...v1.30.0) (2026-07-08)


### Features

* add webmail dev access, CORS origins, and TURN relay port settings ([8e43b6e](https://github.com/themadorg/madmail-admin-web/commit/8e43b6ebd34f1e88ed3fbff4731b80cef6dd0d8e))

# [1.29.0](https://github.com/themadorg/madmail-admin-web/compare/v1.28.0...v1.29.0) (2026-06-15)


### Features

* add federation body size management ([23679a8](https://github.com/themadorg/madmail-admin-web/commit/23679a81fee745a71c2a188ca8ac850ceaad45d8))

# [1.28.0](https://github.com/themadorg/madmail-admin-web/compare/v1.27.1...v1.28.0) (2026-06-10)


### Features

* add push notification management and admin path normalization ([afa09e0](https://github.com/themadorg/madmail-admin-web/commit/afa09e0b2d0abc66fc6c4f5c3c5ad0c73fd07b07))

## [1.27.1](https://github.com/themadorg/madmail-admin-web/compare/v1.27.0...v1.27.1) (2026-05-27)


### Bug Fixes

* prevent request loop in data prefetching ([a399e3c](https://github.com/themadorg/madmail-admin-web/commit/a399e3c785c437b94b1f833711e784bf90f8d534))

# [1.27.0](https://github.com/themadorg/madmail-admin-web/compare/v1.26.1...v1.27.0) (2026-05-27)


### Features

* enhance server capabilities and PWA update handling ([c1974dd](https://github.com/themadorg/madmail-admin-web/commit/c1974ddfc948dd7bf26a4752ce9727e48976ca22))

## [1.26.1](https://github.com/themadorg/madmail-admin-web/compare/v1.26.0...v1.26.1) (2026-05-27)


### Bug Fixes

* update Icon component styling for improved visibility ([ab8e8bc](https://github.com/themadorg/madmail-admin-web/commit/ab8e8bc01d40d0258435e2ab5981b4d61a34948a))

# [1.26.0](https://github.com/themadorg/madmail-admin-web/compare/v1.25.1...v1.26.0) (2026-05-27)


### Features

* enhance PWA update experience and improve app icons ([f1ed5d9](https://github.com/themadorg/madmail-admin-web/commit/f1ed5d9920492b6acdee6069a03d686b2c1c8640))

## [1.25.1](https://github.com/themadorg/madmail-admin-web/compare/v1.25.0...v1.25.1) (2026-05-27)


### Bug Fixes

* remove touch-action property from .nav-scroll class in layout.css ([d9ac88c](https://github.com/themadorg/madmail-admin-web/commit/d9ac88c31100e2fbd3bf3d52eca5d5913dc24e47))

# [1.25.0](https://github.com/themadorg/madmail-admin-web/compare/v1.24.1...v1.25.0) (2026-05-27)


### Features

* enhance QR code scanning and camera access management ([4ead7f4](https://github.com/themadorg/madmail-admin-web/commit/4ead7f46e998585f9c0f04637f87cec36d0402f3))

## [1.24.1](https://github.com/themadorg/madmail-admin-web/compare/v1.24.0...v1.24.1) (2026-05-27)


### Bug Fixes

* lockfile fix ([bf6fc55](https://github.com/themadorg/madmail-admin-web/commit/bf6fc555dedb0d8186ae0d4bfe0ee3f535bb7504))

# [1.24.0](https://github.com/themadorg/madmail-admin-web/compare/v1.23.0...v1.24.0) (2026-05-27)


### Features

* **qr:** enhance QR code scanning and update login interface ([3191718](https://github.com/themadorg/madmail-admin-web/commit/31917182f07044e7fbdcb3df1e0e6598a244b14f))

# [1.23.0](https://github.com/themadorg/madmail-admin-web/compare/v1.22.0...v1.23.0) (2026-05-27)


### Features

* **login:** integrate QR code scanning functionality and update translations ([6a56cb6](https://github.com/themadorg/madmail-admin-web/commit/6a56cb689de02a8efc957af0223c6b1a53362ed8))

# [1.22.0](https://github.com/themadorg/madmail-admin-web/compare/v1.21.0...v1.22.0) (2026-05-27)


### Features

* **api:** add isEmbeddedAdminShell function to determine SPA origin ([3e032a8](https://github.com/themadorg/madmail-admin-web/commit/3e032a87a93be33ca1fbbbdf68f1babee3a7098b))

# [1.21.0](https://github.com/themadorg/madmail-admin-web/compare/v1.20.1...v1.21.0) (2026-05-27)


### Features

* add .env.example for Vite dev proxy configuration, update Makefile for local development commands, and enhance API handling in the application ([98703f5](https://github.com/themadorg/madmail-admin-web/commit/98703f5f408af378c1b3a7398bd18e8074c01cdc))

## [1.20.1](https://github.com/themadorg/madmail-admin-web/compare/v1.20.0...v1.20.1) (2026-04-23)


### Bug Fixes

* **admin-web:** sync admin API URL and reload after port changes ([1bfac14](https://github.com/themadorg/madmail-admin-web/commit/1bfac148a25c9ba6002ba09b581dd653d01b63e1))

# [1.20.0](https://github.com/themadorg/madmail-admin-web/compare/v1.19.4...v1.20.0) (2026-04-22)


### Features

* **config:** add separate TLS/STARTTLS ports and dclogin security settings ([92c0df1](https://github.com/themadorg/madmail-admin-web/commit/92c0df10f9bb0661f32e7c6f49af269b12ebabb8))

## [1.19.4](https://github.com/themadorg/madmail-admin-web/compare/v1.19.3...v1.19.4) (2026-04-19)


### Bug Fixes

* enhance internationalization by adding new translation keys and updating components to utilize them ([1bf28fe](https://github.com/themadorg/madmail-admin-web/commit/1bf28fef2404846a0ebc94c22e4004c28d2535bc))

## [1.19.3](https://github.com/themadorg/madmail-admin-web/compare/v1.19.2...v1.19.3) (2026-04-19)


### Bug Fixes

* enhance internationalization support by adding new translation keys and updating existing components to utilize them ([b5a6c54](https://github.com/themadorg/madmail-admin-web/commit/b5a6c54d067a3339e7a9a660cd564342a4043e13))

## [1.19.2](https://github.com/themadorg/madmail-admin-web/compare/v1.19.1...v1.19.2) (2026-04-17)


### Bug Fixes

* update dclogin URL parameters to use SSL for secure connections ([0cca4a9](https://github.com/themadorg/madmail-admin-web/commit/0cca4a90f2cecb44de04e6ae9dbdc086a1383f26))

## [1.19.1](https://github.com/themadorg/madmail-admin-web/compare/v1.19.0...v1.19.1) (2026-04-14)


### Bug Fixes

* Copy to clipboard work in insecure admin websites ([e77824e](https://github.com/themadorg/madmail-admin-web/commit/e77824eaca99b8f6b24a04d582d31b0ca3c9e123))

# [1.19.0](https://github.com/themadorg/madmail-admin-web/compare/v1.18.0...v1.19.0) (2026-04-13)


### Features

* move account statistics and management actions to the accounts layout header ([2700861](https://github.com/themadorg/madmail-admin-web/commit/2700861341a861402835a533af1e34afc3ba34e7))

# [1.18.0](https://github.com/themadorg/madmail-admin-web/compare/v1.17.0...v1.18.0) (2026-04-13)


### Features

* restructure admin web routes to organize federation and account management pages ([514b03b](https://github.com/themadorg/madmail-admin-web/commit/514b03b787460a99972dd7730a435b3f22cd6c5b))

# [1.17.0](https://github.com/themadorg/madmail-admin-web/compare/v1.16.0...v1.17.0) (2026-04-13)


### Features

* add federation management UI and API support for rules, settings, and server monitoring ([17c063d](https://github.com/themadorg/madmail-admin-web/commit/17c063d55f34e3ada678620fbbbacda7154bfc7f))

# [1.16.0](https://github.com/themadorg/madmail-admin-web/compare/v1.15.0...v1.16.0) (2026-04-13)


### Features

* add webimap and websmtp service toggle controls to admin UI ([ccb38d2](https://github.com/themadorg/madmail-admin-web/commit/ccb38d2d3292166a1f46b72c0c658cd100503ecb))

# [1.15.0](https://github.com/themadorg/madmail-admin-web/compare/v1.14.0...v1.15.0) (2026-04-12)


### Features

* add server version tracking and update checking functionality with UI indicators ([4cc92cc](https://github.com/themadorg/madmail-admin-web/commit/4cc92ccc23987b944b925a3b481a970c6cb15e56))

# [1.14.0](https://github.com/themadorg/madmail-admin-web/compare/v1.13.2...v1.14.0) (2026-04-11)


### Features

* add auto-purge seen configuration and manual purge read blobs action ([309be1a](https://github.com/themadorg/madmail-admin-web/commit/309be1af92210fce362e79c511548adc1c840f15))

## [1.13.2](https://github.com/themadorg/madmail-admin-web/compare/v1.13.1...v1.13.2) (2026-04-11)


### Performance Improvements

* update dashboard state incrementally and add disk usage statistics to UI ([1da845c](https://github.com/themadorg/madmail-admin-web/commit/1da845ce6a1b0679e3cb57c9cd34eb6705ac75fb))

## [1.13.1](https://github.com/themadorg/madmail-admin-web/compare/v1.13.0...v1.13.1) (2026-04-11)


### Bug Fixes

* add registration token ([1798cd4](https://github.com/themadorg/madmail-admin-web/commit/1798cd42eb9d21440cff81bb68300b97ba225b79))

# [1.13.0](https://github.com/themadorg/madmail-admin-web/compare/v1.12.0...v1.13.0) (2026-04-02)


### Features

* **exchanger:** implement remote relay management UI ([6af75e2](https://github.com/themadorg/madmail-admin-web/commit/6af75e2ddca470e434a36a10e290720f3b682a09))

# [1.12.0](https://github.com/themadorg/madmail-admin-web/compare/v1.11.0...v1.12.0) (2026-03-24)


### Features

* add frontpage language setting to services tab ([6169fb5](https://github.com/themadorg/madmail-admin-web/commit/6169fb519c61631249fc24b9ecb19791613788f1))

# [1.11.0](https://github.com/themadorg/madmail-admin-web/compare/v1.10.0...v1.11.0) (2026-03-16)


### Features

* **proxy:** add proxy management tab with per-transport toggles ([afa3ece](https://github.com/themadorg/madmail-admin-web/commit/afa3eceef149e9f8e5e0626531e430f81a149e35))

# [1.10.0](https://github.com/themadorg/madmail-admin-web/compare/v1.9.0...v1.10.0) (2026-03-04)


### Features

* **queue:** add message blob purge UI with retention selector ([091c157](https://github.com/themadorg/madmail-admin-web/commit/091c157988aeecff54ca22a4faf65daaddb7c13a))

# [1.9.0](https://github.com/themadorg/madmail-admin-web/compare/v1.8.0...v1.9.0) (2026-03-04)


### Features

* **i18n:** add notice form translations for fa, es, ru ([80bf97c](https://github.com/themadorg/madmail-admin-web/commit/80bf97cb29be16435cb516573d849879c141c935))

# [1.8.0](https://github.com/themadorg/madmail-admin-web/compare/v1.7.0...v1.8.0) (2026-03-04)


### Features

* add admin notice page for sending emails to users ([d8f6d4e](https://github.com/themadorg/madmail-admin-web/commit/d8f6d4ea942517586a11737df4fa0dd852fabc63))

# [1.7.0](https://github.com/themadorg/madmail-admin-web/compare/v1.6.2...v1.7.0) (2026-03-04)


### Features

* add admin web dashboard toggle and path configuration ([630a94f](https://github.com/themadorg/madmail-admin-web/commit/630a94f93f09bce7497f7985cdb22e77fd58ee4b))

## [1.6.2](https://github.com/themadorg/madmail-admin-web/compare/v1.6.1...v1.6.2) (2026-02-24)


### Bug Fixes

* add in-app proxy in Electron to bypass CORS and self-signed certs ([7cc30b5](https://github.com/themadorg/madmail-admin-web/commit/7cc30b53d8ad428b6f2d52f741dec5588b7a9add))

## [1.6.1](https://github.com/themadorg/madmail-admin-web/compare/v1.6.0...v1.6.1) (2026-02-20)


### Bug Fixes

* **ci:** update bun lockfile and remove package-lock.json ([5ef4616](https://github.com/themadorg/madmail-admin-web/commit/5ef46165c0186e3a3960938f0ae359cc9685fafc))

# [1.6.0](https://github.com/themadorg/madmail-admin-web/compare/v1.5.4...v1.6.0) (2026-02-20)


### Features

* enhance shadowsocks with real-time URL and QR code ([007faf0](https://github.com/themadorg/madmail-admin-web/commit/007faf02bae4132fadf9686ca55a8c77a5ca8e74))

## [1.5.4](https://github.com/themadorg/madmail-admin-web/compare/v1.5.3...v1.5.4) (2026-02-20)


### Bug Fixes

* **ci:** upload raw binaries to release (both AppImage and exe) ([22d640b](https://github.com/themadorg/madmail-admin-web/commit/22d640b24f0131073d1a4d3631de7ffbf7694295))

## [1.5.3](https://github.com/themadorg/madmail-admin-web/compare/v1.5.2...v1.5.3) (2026-02-20)


### Bug Fixes

* **ci:** zip Electron artifacts before uploading to GitHub Releases ([5bd5c93](https://github.com/themadorg/madmail-admin-web/commit/5bd5c9369ca5f28d1691a5751502b5f897564686))
* reduce Electron AppImage size from 109MB to 76MB ([9fb3c39](https://github.com/themadorg/madmail-admin-web/commit/9fb3c39b5b54e4e3c1f093de8cde3518c6a2a217))
* use normal compression for fast AppImage startup ([2bd6f73](https://github.com/themadorg/madmail-admin-web/commit/2bd6f73bd69c2af179c01eb5c6af30aa41ca071a))

## [1.5.2](https://github.com/themadorg/madmail-admin-web/compare/v1.5.1...v1.5.2) (2026-02-20)


### Bug Fixes

* **ci:** reduce Electron package size and upload to GitHub Releases ([9e87a23](https://github.com/themadorg/madmail-admin-web/commit/9e87a23833e021cfdd4c032755c3505b0cdef33d))

## [1.5.1](https://github.com/themadorg/madmail-admin-web/compare/v1.5.0...v1.5.1) (2026-02-20)


### Bug Fixes

* **ci:** disable electron-builder auto-publish in CI ([ade5faa](https://github.com/themadorg/madmail-admin-web/commit/ade5faa83425ae38da54491e2725ec2682f63af3))

# [1.5.0](https://github.com/themadorg/madmail-admin-web/compare/v1.4.2...v1.5.0) (2026-02-20)


### Bug Fixes

* resolve issue ([6c15178](https://github.com/themadorg/madmail-admin-web/commit/6c151786860eac8ab0ed8e4ddd01ee14daeb9774))


### Features

* add Electron desktop builds (AppImage + Windows) ([557e035](https://github.com/themadorg/madmail-admin-web/commit/557e0355339ef0bec70e2660a852014004698396))

## [1.4.2](https://github.com/themadorg/madmail-admin-web/compare/v1.4.1...v1.4.2) (2026-02-19)


### Bug Fixes

* **ci:** add packages write permission to allow pushing to ghcr.io ([3124595](https://github.com/themadorg/madmail-admin-web/commit/3124595d574c00ec831a0ad34de25646e9e15df4))

## [1.4.1](https://github.com/themadorg/madmail-admin-web/compare/v1.4.0...v1.4.1) (2026-02-19)


### Bug Fixes

* add docker image build and publish ([b163b53](https://github.com/themadorg/madmail-admin-web/commit/b163b5334e3afc924d253fa5204c4e895bbc67db))

# [1.4.0](https://github.com/themadorg/madmail-admin-web/compare/v1.3.1...v1.4.0) (2026-02-19)


### Features

* use custom domain admin.madmail.chat and support root deployment ([9fc2690](https://github.com/themadorg/madmail-admin-web/commit/9fc2690eb93c114fcd2c81515c849a619177b3eb))

## [1.3.1](https://github.com/themadorg/madmail-admin-web/compare/v1.3.0...v1.3.1) (2026-02-19)


### Bug Fixes

* SW not intercepting cross-origin API calls, add cert trust helper in login ([2d6374e](https://github.com/themadorg/madmail-admin-web/commit/2d6374e9d4538b031d77c40fcc96660380565caa))

# [1.3.0](https://github.com/themadorg/madmail-admin-web/compare/v1.2.3...v1.3.0) (2026-02-19)


### Features

* add PWA support with service worker, manifest, version checking, and responsive layout ([1992d00](https://github.com/themadorg/madmail-admin-web/commit/1992d00c2d245eb6433ee4af1fd6ab26d8b6a576))

## [1.2.3](https://github.com/themadorg/madmail-admin-web/compare/v1.2.2...v1.2.3) (2026-02-19)


### Bug Fixes

* move version badge below login card ([992f5ef](https://github.com/themadorg/madmail-admin-web/commit/992f5ef6525992cb149a2dcc90ce1d55bcfbd817))

## [1.2.2](https://github.com/themadorg/madmail-admin-web/compare/v1.2.1...v1.2.2) (2026-02-19)


### Bug Fixes

* add 404.html SPA fallback for GitHub Pages and fix svelte:component deprecation ([99f351d](https://github.com/themadorg/madmail-admin-web/commit/99f351d10c64bf9e03e3b85f6bde1b24a7a7bbda))

## [1.2.1](https://github.com/themadorg/madmail-admin-web/compare/v1.2.0...v1.2.1) (2026-02-19)


### Bug Fixes

* rename dns to endpoint cache in state, i18n, and page ([ee97a05](https://github.com/themadorg/madmail-admin-web/commit/ee97a05618ac52ae7f43952c17c273a3c4c084c7))

# [1.2.0](https://github.com/themadorg/madmail-admin-web/compare/v1.1.0...v1.2.0) (2026-02-19)


### Features

* add GitHub repo link button ([5ccb005](https://github.com/themadorg/madmail-admin-web/commit/5ccb0050ba5ee89310ac58fd074588af210a844a))

# [1.1.0](https://github.com/themadorg/madmail-admin-web/compare/v1.0.2...v1.1.0) (2026-02-19)


### Features

* display app version in login page and header ([cbf950f](https://github.com/themadorg/madmail-admin-web/commit/cbf950ff8fc6b58442005e5b6293e4d20b2059bd))

## [1.0.2](https://github.com/themadorg/madmail-admin-web/compare/v1.0.1...v1.0.2) (2026-02-19)


### Bug Fixes

* add github plugin for creating releases ([4060c74](https://github.com/themadorg/madmail-admin-web/commit/4060c74f0c44c0e2376d0c5671f7db2da58d2e14))

## [1.0.1](https://github.com/themadorg/madmail-admin-web/compare/v1.0.0...v1.0.1) (2026-02-19)


### Bug Fixes

* update lockfile with semantic-release dependencies ([89fcf5a](https://github.com/themadorg/madmail-admin-web/commit/89fcf5ad061bc4202b4c3f1c78a5b54669a8981e))

# 1.0.0 (2026-02-19)


### Features

* initial admin web panel ([1ea7825](https://github.com/themadorg/madmail-admin-web/commit/1ea78255aadfcb959166b7e38a827c0c9bbb562e))
