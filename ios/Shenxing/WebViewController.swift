import UIKit
import WebKit
import PhotosUI
import UniformTypeIdentifiers

final class WebViewController: UIViewController, WKScriptMessageHandler,
    WKNavigationDelegate, UIDocumentPickerDelegate, PHPickerViewControllerDelegate {

    private var webView: WKWebView!
    private var imageKey: String?
    private var applicationRoot: URL!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        let controller = WKUserContentController()
        controller.add(self, name: "shenxing")
        if let bridgeURL = Bundle.main.url(forResource: "Bridge", withExtension: "js"),
           let bridge = try? String(contentsOf: bridgeURL, encoding: .utf8) {
            controller.addUserScript(WKUserScript(
                source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true
            ))
        }
        let configuration = WKWebViewConfiguration()
        configuration.userContentController = controller
        configuration.websiteDataStore = .default()
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = .systemBackground
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor)
        ])
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("assets"),
              FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path)
        else {
            showError("应用资源不完整，请重新安装。")
            return
        }
        applicationRoot = root
        webView.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        NotificationCenter.default.addObserver(
            self, selector: #selector(saveDraft),
            name: UIApplication.willResignActiveNotification, object: nil
        )
    }

    @objc private func saveDraft() {
        webView.evaluateJavaScript("window.persistDraft && window.persistDraft()", completionHandler: nil)
    }

    func webView(
        _ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = navigationAction.request.url, let root = applicationRoot else {
            decisionHandler(.cancel)
            return
        }
        let local = url.isFileURL && url.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path + "/")
        decisionHandler(local ? .allow : .cancel)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              let url = message.frameInfo.request.url, url.isFileURL,
              let root = applicationRoot,
              url.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path + "/"),
              let body = message.body as? [String: String],
              let action = body["action"] else { return }
        switch action {
        case "export":
            if let value = body["value"] { exportData(value) }
        case "import":
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.json, .data], asCopy: true)
            picker.delegate = self
            picker.allowsMultipleSelection = false
            present(picker, animated: true)
        case "pickImage":
            guard let key = body["key"], key.range(of: "^[a-zA-Z0-9_-]+$", options: .regularExpression) != nil else { return }
            imageKey = key
            var configuration = PHPickerConfiguration()
            configuration.filter = .images
            configuration.selectionLimit = 1
            let picker = PHPickerViewController(configuration: configuration)
            picker.delegate = self
            present(picker, animated: true)
        default:
            break
        }
    }

    private func exportData(_ value: String) {
        do {
            let directory = FileManager.default.temporaryDirectory.appendingPathComponent("exports")
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            let file = directory.appendingPathComponent("三思而后行-备份.json")
            try value.write(to: file, atomically: true, encoding: .utf8)
            let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            share.popoverPresentationController?.sourceView = view
            share.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            present(share, animated: true)
        } catch {
            showError("备份文件无法保存，请重试。")
        }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let url = urls.first else { return }
        let access = url.startAccessingSecurityScopedResource()
        defer { if access { url.stopAccessingSecurityScopedResource() } }
        do {
            let size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
            guard size <= 8_000_000 else { throw CocoaError(.fileReadTooLarge) }
            let data = try Data(contentsOf: url)
            guard data.count <= 8_000_000, let text = String(data: data, encoding: .utf8) else {
                throw CocoaError(.fileReadCorruptFile)
            }
            call("window.onImportResult", arguments: [text])
        } catch {
            showError("无法读取备份，请选择 8 MB 以内的 JSON 文件。")
        }
    }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard let key = imageKey else { return }
        imageKey = nil
        guard let provider = results.first?.itemProvider else { return }
        guard provider.canLoadObject(ofClass: UIImage.self) else {
            call("window.onThemeImageSelected", arguments: [key, false, "请选择可读取的图片。"])
            return
        }
        provider.loadObject(ofClass: UIImage.self) { [weak self] object, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                guard let image = object as? UIImage else {
                    self.call("window.onThemeImageSelected", arguments: [key, false, "图片无法读取。"])
                    return
                }
                let ratio = min(1, min(1600 / image.size.width, 2200 / image.size.height))
                let size = CGSize(width: max(1, image.size.width * ratio), height: max(1, image.size.height * ratio))
                let format = UIGraphicsImageRendererFormat()
                format.scale = 1
                let resized = UIGraphicsImageRenderer(size: size, format: format).image { _ in
                    image.draw(in: CGRect(origin: .zero, size: size))
                }
                guard let data = resized.jpegData(compressionQuality: 0.82), data.count <= 5_500_000 else {
                    self.call("window.onThemeImageSelected", arguments: [key, false, "图片过大，请换一张。"])
                    return
                }
                let value = "data:image/jpeg;base64," + data.base64EncodedString()
                guard let encoded = try? JSONSerialization.data(withJSONObject: [key, value]),
                      let parameters = String(data: encoded, encoding: .utf8) else { return }
                self.webView.evaluateJavaScript("""
                    (() => {
                      const [key, value] = \(parameters);
                      const saved = Native.saveThemeBackground(key, value);
                      window.onThemeImageSelected(key, saved, saved ? "" : "图片没有保存成功，请检查存储空间。");
                    })();
                    """, completionHandler: nil)
            }
        }
    }

    private func call(_ function: String, arguments: [Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: arguments),
              let json = String(data: data, encoding: .utf8) else { return }
        webView.evaluateJavaScript("\(function) && \(function)(...\(json))", completionHandler: nil)
    }

    private func showError(_ text: String) {
        let alert = UIAlertController(title: "三思而后行", message: text, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "好", style: .default))
        present(alert, animated: true)
    }
}
