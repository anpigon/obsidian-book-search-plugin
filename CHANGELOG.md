# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [0.19.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.19.0...0.19.1) (2026-12-26)


### Bug Fixes

* suggest variables for the text before the cursor in the file name ([2242bad](https://github.com/anpigon/obsidian-book-search-plugin/commit/2242bad7d835df2db1554c5ac4e07ad87aff9843))

## [0.19.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.18.1...0.19.0) (2026-12-25)


### Features

* show the settings in Obsidian's settings search ([f2850a4](https://github.com/anpigon/obsidian-book-search-plugin/commit/f2850a43d724964db74fdc1d6638c27723f2fc6b))


### Bug Fixes

* keep a key that is typed while another one is being saved ([530d910](https://github.com/anpigon/obsidian-book-search-plugin/commit/530d9104be9db450bb0a5e25a2db08fa94a17322))

## [0.18.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.18.0...0.18.1) (2026-12-25)


### Features

* add the funding link to the manifest ([1762e41](https://github.com/anpigon/obsidian-book-search-plugin/commit/1762e41a30dd094f4e656c65cf8cfccad3e567f5))


### Bug Fixes

* say why a note is empty when the template file is missing or empty ([dc704df](https://github.com/anpigon/obsidian-book-search-plugin/commit/dc704df7e9c6c97a04f70934752683f5a091cee7))

## [0.18.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.17.0...0.18.0) (2026-12-24)


### Features

* add the authorLinks template variable ([1f24ca6](https://github.com/anpigon/obsidian-book-search-plugin/commit/1f24ca6766fde1f7649cca7d1f034b7bfe769f86))

## [0.17.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.16.0...0.17.0) (2026-12-23)


### Features

* offer to open or update a book note that already exists ([a52f6ce](https://github.com/anpigon/obsidian-book-search-plugin/commit/a52f6ce20441129bcda4da1a25bae71346d44b0d)), closes [#124](https://github.com/anpigon/obsidian-book-search-plugin/issues/124)


### Bug Fixes

* keep blank lines and quoted keys intact when adding properties ([ffa7a2d](https://github.com/anpigon/obsidian-book-search-plugin/commit/ffa7a2d44655187a02d56d490427bd36b3f6a6c4)), closes [#124](https://github.com/anpigon/obsidian-book-search-plugin/issues/124)


### Docs

* keep the example template valid YAML and drop a dead sponsor link ([dd35ffa](https://github.com/anpigon/obsidian-book-search-plugin/commit/dd35ffa721bb23d118f93d9af4fd58e2fe934077))
* rewrite the Korean README and correct the English one ([054ecd9](https://github.com/anpigon/obsidian-book-search-plugin/commit/054ecd91637c4e727863919bf2f6a906c14fa237))

## [0.16.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.15.1...0.16.0) (2026-12-22)


### Features

* choose a category from your own list ([31ab2b1](https://github.com/anpigon/obsidian-book-search-plugin/commit/31ab2b1cc0a29671b16e4e91de69a0a3fb6cf605)), closes [#125](https://github.com/anpigon/obsidian-book-search-plugin/issues/125)
* follow the Obsidian plugin guidelines in the UI and release ([7ad3a89](https://github.com/anpigon/obsidian-book-search-plugin/commit/7ad3a8901a73659adae9dfe817f6fb553e4eaefc))


### Bug Fixes

* ask for a category only when a variable uses it ([1ee40c4](https://github.com/anpigon/obsidian-book-search-plugin/commit/1ee40c4c9846e17d67a078118b6f5d0a8c7991a2)), closes [#125](https://github.com/anpigon/obsidian-book-search-plugin/issues/125)
* require Obsidian 1.4.0, the version createFolder is documented for ([2e7f802](https://github.com/anpigon/obsidian-book-search-plugin/commit/2e7f802a7f8e5ac3b6468b6ac58822f6ecc21bba))


### Docs

* name the plugin's author in the license ([b057330](https://github.com/anpigon/obsidian-book-search-plugin/commit/b05733044c8491237ed3bb87fabf4e2f0d9142db))
* state the MIT license in the README ([51d9571](https://github.com/anpigon/obsidian-book-search-plugin/commit/51d9571dcf530cba46f036a0f91fb7f1581fa16f))

### [0.15.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.15.0...0.15.1) (2026-12-22)


### Bug Fixes

* resolve the errors of the community directory review ([82a93a9](https://github.com/anpigon/obsidian-book-search-plugin/commit/82a93a98a074c37cfb0b2e302acc7a03517d3690))

## [0.15.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.14.0...0.15.0) (2026-12-22)


### Features

* add {{noteName}} and link to the book note by its file name ([4afb0ba](https://github.com/anpigon/obsidian-book-search-plugin/commit/4afb0ba0860ae660df1d08629b195b245494e1ff))
* add a command that appends a book to one note ([b62c5f1](https://github.com/anpigon/obsidian-book-search-plugin/commit/b62c5f159a5e3cf7f6641b9d3f8b49bfd57a29f6))


### Bug Fixes

* keep appends on the right note and never rewrite it ([903febc](https://github.com/anpigon/obsidian-book-search-plugin/commit/903febc96de29642e45c7e5067b03578445582c2))
* make {{noteName}} follow the front matter merge and cover path ([08e4f3d](https://github.com/anpigon/obsidian-book-search-plugin/commit/08e4f3d3d9a748d86d719be68b263b97356c12bc))
* rename only note names that end in a bracket ([6b5a15e](https://github.com/anpigon/obsidian-book-search-plugin/commit/6b5a15e57cbc87357048cc3b4f8ced19823df427))


### Docs

* **agents:** add GitHub account rule and app testing tips ([395dada](https://github.com/anpigon/obsidian-book-search-plugin/commit/395dada378dd145c1ca28de108762007991a160f))
* **agents:** test in a separate Obsidian instance and stop on a missing token ([b99aae9](https://github.com/anpigon/obsidian-book-search-plugin/commit/b99aae98aec3bb86949052379919cd542ef70bda))
* say what happens to brackets in file names ([2d96453](https://github.com/anpigon/obsidian-book-search-plugin/commit/2d964539e525c9f04b6df8393e85cb5dc120d34a))

## [0.14.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.13.1...0.14.0) (2026-12-22)


### Features

* add firstPublishYear and dewey template variables ([fb179cc](https://github.com/anpigon/obsidian-book-search-plugin/commit/fb179cc54db5a213b6b38fece31a0524cdbc657c))


### Bug Fixes

* keep covers apart for shared file names and ignore odd Dewey values ([b7c82be](https://github.com/anpigon/obsidian-book-search-plugin/commit/b7c82be49cded509fbf09ee3d0c799c67c7efefe))

### [0.13.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.13.0...0.13.1) (2026-12-22)


### Bug Fixes

* make Open Library the default and explain that Google needs a key ([b56a455](https://github.com/anpigon/obsidian-book-search-plugin/commit/b56a455f1b6d3f1bbce0f9f945ccd8993a470269))
* refresh an open settings tab after switching provider ([9627f6c](https://github.com/anpigon/obsidian-book-search-plugin/commit/9627f6ccae324412a8cfdf49df9d24c0168c71ad))

## [0.13.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.12.0...0.13.0) (2026-12-22)


### Features

* add more template variables and a citation key ([33f8a39](https://github.com/anpigon/obsidian-book-search-plugin/commit/33f8a397273ad53f7f57df99f00c2711d293c60a))


### Bug Fixes

* keep non-Latin marks, merged authors and covers right with citekey ([ae96c54](https://github.com/anpigon/obsidian-book-search-plugin/commit/ae96c54bccd6bf15901f70c0ee1ac8117974f3cf))


### Docs

* say that a repeated citation key does not create a note; test Kakao ([90ac612](https://github.com/anpigon/obsidian-book-search-plugin/commit/90ac6122e777f45ad461e6c1066dbd947c3a1532))

## [0.12.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.11.0...0.12.0) (2026-12-22)


### Features

* add a command to insert a book at the cursor ([e0e40d1](https://github.com/anpigon/obsidian-book-search-plugin/commit/e0e40d11bb79b4bea2538ffc6b3d6032aaf5df84)), closes [#67](https://github.com/anpigon/obsidian-book-search-plugin/issues/67)
* prefill the book search with the selected text ([80f9780](https://github.com/anpigon/obsidian-book-search-plugin/commit/80f978022593c85eb5dfc81ce1ee4753a56a9c7d)), closes [#90](https://github.com/anpigon/obsidian-book-search-plugin/issues/90)
* support variables in the save folder and subfolders in the file name ([61138a4](https://github.com/anpigon/obsidian-book-search-plugin/commit/61138a4488be30a4751e39699a5d74a9ae7d2354)), closes [#89](https://github.com/anpigon/obsidian-book-search-plugin/issues/89) [#30](https://github.com/anpigon/obsidian-book-search-plugin/issues/30)


### Bug Fixes

* address review of save folder variables ([e6e2f0e](https://github.com/anpigon/obsidian-book-search-plugin/commit/e6e2f0e40fb14027c92ae61c51cd30d2304da94c))
* guard Templater processing when inserting at the cursor ([b41b603](https://github.com/anpigon/obsidian-book-search-plugin/commit/b41b6038b5dfd9db697668acb0e9ff61af9e3a42))
* keep a moved insertion on its own line ([c19eae6](https://github.com/anpigon/obsidian-book-search-plugin/commit/c19eae60cf26c479b9934c90092a609c2936e3e6))
* keep cover image names unambiguous ([e9009f3](https://github.com/anpigon/obsidian-book-search-plugin/commit/e9009f37622fd157f6c8795f01cb617accaba409))
* run Templater on the inserted body only and keep the selection when it is empty ([a144fef](https://github.com/anpigon/obsidian-book-search-plugin/commit/a144fef670406f369dd21251d4a112eaa3f9021b))
* save covers into the existing folder when only letter case differs ([b8bc352](https://github.com/anpigon/obsidian-book-search-plugin/commit/b8bc3523e7511255a1dffed185bf8fc365f5ada6))
* **security:** do not read a quote inside a script comment as a string ([d20b8f8](https://github.com/anpigon/obsidian-book-search-plugin/commit/d20b8f8486807a6f23074f9923cb343d00490471))
* **security:** escape default frontmatter output and skip regex literals in script blocks ([d162750](https://github.com/anpigon/obsidian-book-search-plugin/commit/d1627505b42c3382ea657f08d49e5fb2de9d9f73))
* **security:** harden template rendering against provider data ([611bbee](https://github.com/anpigon/obsidian-book-search-plugin/commit/611bbee36895df488b892536b27f7aa3df1a25cf))
* **security:** keep the join guard across empty values ([fcf8780](https://github.com/anpigon/obsidian-book-search-plugin/commit/fcf8780bf8fd62355aa732950c1dc62fe156ac32))
* **security:** leave the user's front matter as written while escaping book data ([e9fee83](https://github.com/anpigon/obsidian-book-search-plugin/commit/e9fee83aecc5e1016ed8101992ce8e8fba0b0fca))
* tag cover names with a hash of the note path ([a074334](https://github.com/anpigon/obsidian-book-search-plugin/commit/a074334000976a5d47d587e0c1a8e8bc4c911376))


### Docs

* restore CRLF line endings in README ([a94c174](https://github.com/anpigon/obsidian-book-search-plugin/commit/a94c174b9e699a5a83d66077d07641bf8a000672))


### Styling

* move an import away from lines other branches change ([1a22f67](https://github.com/anpigon/obsidian-book-search-plugin/commit/1a22f67938142ef59dfb4716e1738f68a49a5ff8))


### Code Refactoring

* use the shared escapeTemplateTags helper ([1eacf74](https://github.com/anpigon/obsidian-book-search-plugin/commit/1eacf74e7b2f4b30f469fa9be9817e8241ae786a))

## [0.11.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.10.0...0.11.0) (2026-12-21)


### Features

* **google:** use a higher-resolution cover for the selected book ([635dce9](https://github.com/anpigon/obsidian-book-search-plugin/commit/635dce961d504187b4d3cfdf773cb4a0401e2f42)), closes [#48](https://github.com/anpigon/obsidian-book-search-plugin/issues/48)
* **template:** add {{publishYear}} and document Goodreads link and description length ([68948e9](https://github.com/anpigon/obsidian-book-search-plugin/commit/68948e96f13d2c5b7e0d89623ef14fe26d43e9be)), closes [#66](https://github.com/anpigon/obsidian-book-search-plugin/issues/66) [#80](https://github.com/anpigon/obsidian-book-search-plugin/issues/80) [#98](https://github.com/anpigon/obsidian-book-search-plugin/issues/98)


### Bug Fixes

* **google:** also set coverLargeUrl so saved covers use the larger image ([10b2588](https://github.com/anpigon/obsidian-book-search-plugin/commit/10b2588c94925b27097e7e3b43641a25a116167c))
* **template:** let the computed publishYear win and make README examples robust ([d245a4a](https://github.com/anpigon/obsidian-book-search-plugin/commit/d245a4a790d83986e547ccc2a7f7e40d2dd603eb))

## [0.10.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.9.0...0.10.0) (2026-12-21)


### Code Refactoring

* remove the Naver book search provider ([3446b51](https://github.com/anpigon/obsidian-book-search-plugin/commit/3446b51ce7c97ad585c073a9c7b371abacd1c204)), closes [#161](https://github.com/anpigon/obsidian-book-search-plugin/issues/161)

## [0.9.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.8.4...0.9.0) (2026-12-21)


### Features

* **kakao:** add Kakao book search provider for the ended Naver API ([f62925c](https://github.com/anpigon/obsidian-book-search-plugin/commit/f62925cf4dcf96db9dd4f3c7230093d5bae339f6)), closes [#161](https://github.com/anpigon/obsidian-book-search-plugin/issues/161)


### Bug Fixes

* **settings:** clear key fields after saving and hide Ask for Locale for providers without locale ([ce591a7](https://github.com/anpigon/obsidian-book-search-plugin/commit/ce591a7ab9c3cd4dc34112a36703662f3ed1134b)), closes [#161](https://github.com/anpigon/obsidian-book-search-plugin/issues/161)

### [0.8.4](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.8.3...0.8.4) (2026-12-21)


### Features

* **naver:** warn that the Naver book search API has ended and switch users to Google ([bac5ab1](https://github.com/anpigon/obsidian-book-search-plugin/commit/bac5ab11964c31386e102371efb6399672db5a9e))

### [0.8.3](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.8.2...0.8.3) (2026-12-21)


### Bug Fixes

* **cover:** save cover images through the vault and fetch them over https ([a3a92fc](https://github.com/anpigon/obsidian-book-search-plugin/commit/a3a92fc8dfef5a1dc977977b38ffe4d689b21c92))
* **filename:** keep commas in generated file names ([80ebd8f](https://github.com/anpigon/obsidian-book-search-plugin/commit/80ebd8fe49a94801e77fc7e37c0572e401acaf3a))
* **filename:** truncate generated file names to a safe byte length ([2433c64](https://github.com/anpigon/obsidian-book-search-plugin/commit/2433c64aace2327a3970d82581c68910c0c21cd4))
* **insert:** add metadata inside an existing frontmatter ([25fa898](https://github.com/anpigon/obsidian-book-search-plugin/commit/25fa898d52497b008052a3eed61175136a67fba3))
* **modal:** focus the search input when the Search Book modal opens ([3a71a65](https://github.com/anpigon/obsidian-book-search-plugin/commit/3a71a657ae62496b12f6b6019c77e604e756ac81))


### Docs

* **readme:** fix cover image lines in the example template ([cd459a3](https://github.com/anpigon/obsidian-book-search-plugin/commit/cd459a3822038e0cc4abbb3126120a90197961a3))

### [0.8.2](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.8.1...0.8.2) (2026-12-21)


### Bug Fixes

* create missing note and cover folders and report cover save failures ([6a997ef](https://github.com/anpigon/obsidian-book-search-plugin/commit/6a997ef57d91883dc3c94d66483b8940881b1ae1)), closes [#102](https://github.com/anpigon/obsidian-book-search-plugin/issues/102) [#113](https://github.com/anpigon/obsidian-book-search-plugin/issues/113) [#133](https://github.com/anpigon/obsidian-book-search-plugin/issues/133) [#106](https://github.com/anpigon/obsidian-book-search-plugin/issues/106) [#112](https://github.com/anpigon/obsidian-book-search-plugin/issues/112)
* **google:** explain API errors by status code and verify the key with a real request ([5adc012](https://github.com/anpigon/obsidian-book-search-plugin/commit/5adc012235f53d4512abf1280f27b6c804306b4f)), closes [#152](https://github.com/anpigon/obsidian-book-search-plugin/issues/152) [#73](https://github.com/anpigon/obsidian-book-search-plugin/issues/73) [#128](https://github.com/anpigon/obsidian-book-search-plugin/issues/128) [#163](https://github.com/anpigon/obsidian-book-search-plugin/issues/163) [#121](https://github.com/anpigon/obsidian-book-search-plugin/issues/121) [#159](https://github.com/anpigon/obsidian-book-search-plugin/issues/159) [#120](https://github.com/anpigon/obsidian-book-search-plugin/issues/120) [#164](https://github.com/anpigon/obsidian-book-search-plugin/issues/164)
* **google:** keep array and string defaults when optional fields are missing ([1614a91](https://github.com/anpigon/obsidian-book-search-plugin/commit/1614a9167dacc1ef1c77449ec5485a6501a278b3)), closes [#101](https://github.com/anpigon/obsidian-book-search-plugin/issues/101)
* **google:** search ISBNs with the isbn: qualifier and drop language restriction ([fb74948](https://github.com/anpigon/obsidian-book-search-plugin/commit/fb74948dd623b2b85ec0933ed1b562a25b1d9d5b)), closes [#57](https://github.com/anpigon/obsidian-book-search-plugin/issues/57) [#138](https://github.com/anpigon/obsidian-book-search-plugin/issues/138) [#49](https://github.com/anpigon/obsidian-book-search-plugin/issues/49) [#126](https://github.com/anpigon/obsidian-book-search-plugin/issues/126)
* **settings:** attach suggestion list to the input document so popout settings work ([887b7d3](https://github.com/anpigon/obsidian-book-search-plugin/commit/887b7d37dd3e13bc9c471b1f0b439f073181ab9f)), closes [#162](https://github.com/anpigon/obsidian-book-search-plugin/issues/162)

### [0.8.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.8.0...0.8.1) (2026-12-20)


### Bug Fixes

* **frontmatter:** write valid YAML instead of dropping or entity-encoding values ([bc8d045](https://github.com/anpigon/obsidian-book-search-plugin/commit/bc8d045d67f4b9a8dabaa629abe36c08720401bc))

## [0.8.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.7.5...0.8.0) (2026-12-20)


### Features

* add Open Library service provider ([66e8db7](https://github.com/anpigon/obsidian-book-search-plugin/commit/66e8db70153f415b8e4e9794cc4abef6b5611ddd))


### Bug Fixes

* avoid replaceAll so the build passes on the ES7 lib ([5b2b08f](https://github.com/anpigon/obsidian-book-search-plugin/commit/5b2b08fc4d65dfa1a354843088f133c5bac4d5cf))
* **openlibrary:** filter call numbers and duplicates from subjects ([b3742d0](https://github.com/anpigon/obsidian-book-search-plugin/commit/b3742d0b894ead98b69ccf1570eeb7e2b5cc253d))
* **openlibrary:** keep ISBNs consistent with matched edition ([265699c](https://github.com/anpigon/obsidian-book-search-plugin/commit/265699c2c1f584cb2932baa19bc9e2865f495107))
* retry only transient 5xx with backoff; honor Retry-After for 429 ([4e89a33](https://github.com/anpigon/obsidian-book-search-plugin/commit/4e89a339bc94153e2c6eff5ee92d92aac87f6e08))
* retry transient Google Books API errors (503/429) ([bce45cb](https://github.com/anpigon/obsidian-book-search-plugin/commit/bce45cbb0699530290951a8d3889448ac09a2793))


### Docs

* add AGENTS.md with empty-vault feature testing rule ([7e50058](https://github.com/anpigon/obsidian-book-search-plugin/commit/7e5005814f8b07c241c40e64f72235b7608a02fc))

### [0.7.5](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.7.4...0.7.5) (2024-10-16)


### Features

* add cover image edge curl option ([a6446bc](https://github.com/anpigon/obsidian-book-search-plugin/commit/a6446bc76914007c59114a222b939b8a3c37d012))

### [0.7.4](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.7.3...0.7.4) (2024-06-19)


### Features

* **BookSearchAPI:** add status check button ([fae92af](https://github.com/anpigon/obsidian-book-search-plugin/commit/fae92af3168897e6a2c3ea9ab8698a1db8946ffb))


### Code Refactoring

* **BookSearchAPI:** no-use createFoldingHeader ([f105054](https://github.com/anpigon/obsidian-book-search-plugin/commit/f1050548c94690b387e0cc561eaf253194a4dbb4))
* change some sentence ([e7d5cd2](https://github.com/anpigon/obsidian-book-search-plugin/commit/e7d5cd2e8f8d28ae1393b1554152271ffae2d0d0))

### [0.7.3](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.7.2...0.7.3) (2024-05-01)


### Bug Fixes

* Update pnpm cache setup in release workflow ([983a097](https://github.com/anpigon/obsidian-book-search-plugin/commit/983a097b851ced684b6d7673a9c37b7766b2f906))

### [0.7.2](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.7.1...0.7.2) (2024-05-01)


### Bug Fixes

* Update pnpm version to 9 ([db79d0b](https://github.com/anpigon/obsidian-book-search-plugin/commit/db79d0b1bf47dc924891c5df5a36c9c904c4246e))

### [0.7.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.6.3...0.7.1) (2024-05-01)

## [0.7.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.6.3...0.7.0) (2024-05-01)

### Features

- Add toggle to keep/remove the locale dropdown in the search modal ([4e3b008](https://github.com/anpigon/obsidian-book-search-plugin/commit/4e3b008eef3d763706bd53ff5b22eb3ac076794c))

### [0.6.3](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.6.1...0.6.3) (2024-03-13)

### [0.6.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.6.0...0.6.1) (2024-03-02)

## [0.6.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.12-beta-3...0.6.0) (2024-03-01)

### [0.5.11](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.10...0.5.11) (2023-07-15)

### [0.5.10](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.9...0.5.10) (2023-04-26)

### [0.5.9](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.8...0.5.9) (2023-01-07)

### [0.5.8](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.8-beta.2...0.5.8) (2022-09-13)

### [0.5.7](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.6...0.5.7) (2022-09-03)

### Features

- support subtitles for Google Books ([f5df652](https://github.com/anpigon/obsidian-book-search-plugin/commit/f5df652387d2e6e55f15e13c7b98cdb7605c95c3))

### [0.5.6](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.5...0.5.6) (2022-08-30)

### Bug Fixes

- Error creating notes on mobile ([acaaf3f](https://github.com/anpigon/obsidian-book-search-plugin/commit/acaaf3f13e2f9dc5b34a182d32d18c5b6ab700c5))

### Code Refactoring

- clean up the response model file ([ef37fa6](https://github.com/anpigon/obsidian-book-search-plugin/commit/ef37fa6390b2158072134bc3d1b18c63a411b959))

### [0.5.5](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.4...0.5.5) (2022-08-22)

### Bug Fixes

- command ([df04c7a](https://github.com/anpigon/obsidian-book-search-plugin/commit/df04c7afce1670fe41dd3eaa68392b1bb172891f))

### [0.5.4](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.3...0.5.4) (2022-08-22)

### Code Refactoring

- No results found ([4859a52](https://github.com/anpigon/obsidian-book-search-plugin/commit/4859a52b00c7e2d6396da2c2df57274bc5618caa))

### [0.5.3](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.2...0.5.3) (2022-08-19)

### Bug Fixes

- the problem that the error toast message is not displayed ([592149e](https://github.com/anpigon/obsidian-book-search-plugin/commit/592149e599ca589e5389e41fd3d1c375ab308e64))

### [0.5.2](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.4.1...0.5.2) (2022-08-17)

### Features

- add "Template file location" option to settings ([aa961cf](https://github.com/anpigon/obsidian-book-search-plugin/commit/aa961cf63bd242c5d77e6d16225e2528279775db))
- add Date Conversion syntax to Template ([7f5a76b](https://github.com/anpigon/obsidian-book-search-plugin/commit/7f5a76b3e88c95393162f186ddfc210a3f01a2bf))
- ServiceProviderModal in settings ([38ca4b2](https://github.com/anpigon/obsidian-book-search-plugin/commit/38ca4b2f195a4d78b86d7446011489983aa6a23f))
- use a template for a book search ([b712c57](https://github.com/anpigon/obsidian-book-search-plugin/commit/b712c57c2f9236e72209a50adc233587cf6e0cba))

### Bug Fixes

- eslint error ([7571eb3](https://github.com/anpigon/obsidian-book-search-plugin/commit/7571eb3bad64b2b1c7b3d3f7ba6e7a5037deef99))
- format some files ([c3aedf5](https://github.com/anpigon/obsidian-book-search-plugin/commit/c3aedf51d37c9cf916a42ff411f36e321bc2d91b))
- makeFileName in utils.ts ([76cbf8d](https://github.com/anpigon/obsidian-book-search-plugin/commit/76cbf8d29379e95d9dcb85decbdb07ad0613b818))
- naver book api ([b6f2969](https://github.com/anpigon/obsidian-book-search-plugin/commit/b6f29696d8861917049d025a15e01a608d40a927))
- use optional chaining If the author name is not in the data ([8ed5b0a](https://github.com/anpigon/obsidian-book-search-plugin/commit/8ed5b0a50058b9f0c1ecfc282f59ee7adf7109cf))

### Reverts

- Revert "chore(release): 0.5.0" ([94429ec](https://github.com/anpigon/obsidian-book-search-plugin/commit/94429ec66f5b583d550fae1c63bfb15ed3dcd48b))

### Code Refactoring

- book search api ([ff8441c](https://github.com/anpigon/obsidian-book-search-plugin/commit/ff8441c58bec820211d38c8f1cf8da6bf19562ad))
- bookSearchModal ([b26b460](https://github.com/anpigon/obsidian-book-search-plugin/commit/b26b460424e6b95263bd05163f67cd7f2f5f9970))
- function searchBookMetadata in main.ts ([60b4477](https://github.com/anpigon/obsidian-book-search-plugin/commit/60b447739af0144b4607d71fa7921512c97448f6))
- google book response ([6bdedf6](https://github.com/anpigon/obsidian-book-search-plugin/commit/6bdedf6627e816101c4ca6cee1c7320c44ac5621))
- GoogleBooksResponse ([a00b2f3](https://github.com/anpigon/obsidian-book-search-plugin/commit/a00b2f3a08d36f001417f5f9bbad482c675a9bfe))
- main.ts ([1d39cb5](https://github.com/anpigon/obsidian-book-search-plugin/commit/1d39cb5dfaa34a284145cb1de5a01e1b3a292997))
- makeFileName ([8274270](https://github.com/anpigon/obsidian-book-search-plugin/commit/82742705d84478bf84c20500b53d82e79ca24efc))
- move modal in folder ([c3f6267](https://github.com/anpigon/obsidian-book-search-plugin/commit/c3f626720da82931ff286cb2b55b0c60f9742332))
- newFileNameEl in settings.ts ([ef95fa9](https://github.com/anpigon/obsidian-book-search-plugin/commit/ef95fa916bfb34bf33d4c20bd3110467b54868fe))
- parse frontmatter ([a2bd894](https://github.com/anpigon/obsidian-book-search-plugin/commit/a2bd8946f8fb7c1f651501aee016333d4c68ffe2))
- searchBookMetadata ([950d1fb](https://github.com/anpigon/obsidian-book-search-plugin/commit/950d1fb3bd3e520ac8936c03bd0606bfb9dea1f3))
- settings.ts ([635dade](https://github.com/anpigon/obsidian-book-search-plugin/commit/635dade0b5c387c080f78243cc2e86a3a2ad106c))
- splitting a function that opens a modal window ([e391d7b](https://github.com/anpigon/obsidian-book-search-plugin/commit/e391d7b2080511986f5748a04204c6f8868fb673))

### [0.5.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.5.0...0.5.1) (2022-08-15)

### Reverts

- Revert "chore(release): 0.5.0" ([efb9984](https://github.com/anpigon/obsidian-book-search-plugin/commit/efb99848701d2cfe5a52ff37c0f67db6153e44ec))

### [0.4.1](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.4.0...0.4.1) (2022-07-24)

### Code Refactoring

- remove unused import in utils.ts ([c525934](https://github.com/anpigon/obsidian-book-search-plugin/commit/c52593443b5dcfb9cf8f3febc4d45df00f3d6a72))

## [0.4.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.3.0...0.4.0) (2022-06-18)

### Features

- add file name option ([83626e7](https://github.com/anpigon/obsidian-book-search-plugin/commit/83626e779be79107e388732957f8307bab311731))
- formatting in the makeFileName function ([537f33f](https://github.com/anpigon/obsidian-book-search-plugin/commit/537f33f29afa8589eef2d84eac3a92badee2a411))

## [0.3.0](https://github.com/anpigon/obsidian-book-search-plugin/compare/0.2.2...0.3.0) (2022-06-13)

### Features

- insert metadata to the note ([64b814a](https://github.com/anpigon/obsidian-book-search-plugin/commit/64b814ad3078fc01b709e4a4cc628f1fd1d16f1a)), closes [#12](https://github.com/anpigon/obsidian-book-search-plugin/issues/12)

### [0.2.2](https://github.dev/anpigon/obsidian-book-search-plugin/compare/0.2.1...0.2.2) (2022-05-13)

### Code Refactoring

- title in settings ([e5074af](https://github.dev/anpigon/obsidian-book-search-plugin/commit/e5074aff44a3cf4e1fd8d702403adbe6bf3bc626))

### [0.2.1](https://github.dev/anpigon/obsidian-book-search-plugin/compare/0.2.0...0.2.1) (2022-05-13)

## [0.2.0](https://github.dev/anpigon/obsidian-book-search-plugin/compare/0.1.0...0.2.0) (2022-05-13)

### Features

- Added default frontmatter key type option [#11](https://github.dev/anpigon/obsidian-book-search-plugin/issues/11) ([d0806e0](https://github.dev/anpigon/obsidian-book-search-plugin/commit/d0806e0133bcd298e05adf3cb12eb822d6bc514a))
- Added option to disable default frontmatter insertion in settings [#9](https://github.dev/anpigon/obsidian-book-search-plugin/issues/9) ([373946a](https://github.dev/anpigon/obsidian-book-search-plugin/commit/373946aeb024882e68c51032271fcd98f9486ae2))

### Bug Fixes

- remove double quotation marks from author ([3d83241](https://github.dev/anpigon/obsidian-book-search-plugin/commit/3d832411781c6ba6f17b66858a2face38f780c14))

### Code Refactoring

- frontMatter in main ([239638c](https://github.dev/anpigon/obsidian-book-search-plugin/commit/239638cb89fa697a7fcec7eb0f1a8fcc6908dadc))
- parseFrontMatter in utils ([58b0d7a](https://github.dev/anpigon/obsidian-book-search-plugin/commit/58b0d7ad0332f14caf42f8006281f1fb06bc23ae))
- remove unnecessary code and formatting ([8d06813](https://github.dev/anpigon/obsidian-book-search-plugin/commit/8d06813c46e73181e8fa27009308f97848f29cbb))
- toFrontMatter ([eff81dd](https://github.dev/anpigon/obsidian-book-search-plugin/commit/eff81dd15ea4e5859dbf96833f70ae1f8d81b850))

## [0.1.0](https://github.dev/anpigon/obsidian-book-search-plugin/compare/0.0.5...0.1.0) (2022-04-30)

### Code Refactoring

- remove FrontMatterCache in utils.ts ([ae9e51d](https://github.dev/anpigon/obsidian-book-search-plugin/commit/ae9e51d9f8fb58ff64d11a502f6f14c92e1fe7bb))

### [0.0.5](https://github.dev/anpigon/obsidian-book-search-plugin/compare/0.0.4...0.0.5) (2022-04-24)

### Bug Fixes

- some performance related code [#5](https://github.dev/anpigon/obsidian-book-search-plugin/issues/5) ([56865d7](https://github.dev/anpigon/obsidian-book-search-plugin/commit/56865d73142bd34c0bcaca11665d381151735e32))

### [0.0.4](https://github.dev/anpigon/obsidian-book-search-plugin/compare/0.0.3...0.0.4) (2022-04-10)

### Code Refactoring

- bookSuggestModal ([2537107](https://github.dev/anpigon/obsidian-book-search-plugin/commit/2537107c06d8e0cc4802d5b9ada9ac1d9abe62a9))
- toFrontMatter in BookModel ([c689b7e](https://github.dev/anpigon/obsidian-book-search-plugin/commit/c689b7e93159d5161e443eaea70df92bc1b93696))

### [0.0.3](https://github.dev/anpigon/obsidian-book-search-plugin/compare/0.0.2...0.0.3) (2022-04-07)

### Code Refactoring

- Include author name in new file name ([46da9a9](https://github.dev/anpigon/obsidian-book-search-plugin/commit/46da9a9042407d689f7ccbe23d0e674ed31639f4))
- main.ts ([8ad77fb](https://github.dev/anpigon/obsidian-book-search-plugin/commit/8ad77fb018cfaaa061f33059a45239e14fd015a3))

### 0.0.2 (2022-04-07)
