# iOS Codemagic implementation plan

Goal is a signed Ad Hoc iOS build of the existing application, queued in Codemagic and followed through completion.

Architecture uses Swift, UIKit and WKWebView with the existing assets. An injected bridge preserves the synchronous Native storage interface and delegates document import, export and image selection to UIKit.

Bundle ID is cn.shenxing.app. The supplied profile is Ad Hoc. Signing resources stay in Codemagic. Existing artwork is reused.

- [ ] Add a failing bridge contract test covering persistence failures and native file operations.
- [ ] Implement the bridge, Swift host, Info.plist and project generator.
- [ ] Add an Ad Hoc Codemagic workflow and verify local contracts and configuration.
- [ ] Push source, configure the profile, start the build and resolve build failures.
- [ ] Verify the signed IPA artifact and report the build link.

Work proceeds in the existing project directory according to WORKSPACE.md. The user requested continued execution. UI connection failures do not block independent local implementation.
