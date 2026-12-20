import tempfile
import unittest
from pathlib import Path
from unittest import mock

import server


class ProviderUrlSaveTests(unittest.TestCase):
    """验证表单保存时订阅 URL 与健康检查配置各自保持正确。"""

    def test_save_preserves_nested_url_and_anchor(self):
        """保存白名单及订阅 URL 后，健康检查和引用锚点仍然有效。"""
        original = """lan-allowed-ips:
  - 127.0.0.1/32
proxy-providers:
  example:
    type: http
    url: https://example.com/old
    health-check:
      url: &check_url https://example.com/check
      interval: 60
proxy-groups:
  - name: example-group
    url: *check_url
"""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config_path = root / "config.yaml"
            config_path.write_text(original, encoding="utf-8")
            with mock.patch.object(server, "APP_DIR", root):
                result = server.save_targeted(config_path, {
                    "baseHash": server.config_hash(original),
                    "lanAllowedIpsText": "- 127.0.0.1/32\n- 192.0.2.10/32",
                    "proxyProviders": [{"name": "example", "url": "https://example.com/new"}],
                })

            saved = config_path.read_text(encoding="utf-8")
            self.assertTrue(result["yaml"]["valid"])
            self.assertIn('    url: "https://example.com/new"', saved)
            self.assertIn("      url: &check_url https://example.com/check", saved)
            parsed = server.load_yaml_mapping(saved)
            self.assertEqual(parsed["proxy-providers"]["example"]["health-check"]["url"], "https://example.com/check")
            self.assertEqual(parsed["proxy-groups"][0]["url"], "https://example.com/check")
            self.assertIn("192.0.2.10/32", parsed["lan-allowed-ips"])


if __name__ == "__main__":
    unittest.main()
