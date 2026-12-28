#!/usr/bin/env python3
"""Tests für die Retry-Logik des Quellen-Link-Checks."""
import unittest
from unittest import mock

import check_fakten_links as mod


class RetryTests(unittest.TestCase):
    def test_retries_503_then_success(self):
        with mock.patch.object(
            mod, "_request", side_effect=[(503, None, "u", False), (200, None, "u", False)]
        ) as req, mock.patch.object(mod.time, "sleep") as sleep:
            self.assertEqual(mod.check("u")[0], 200)
            self.assertEqual(req.call_count, 2)
            self.assertEqual(sleep.call_count, 1)

    def test_returns_503_after_retries(self):
        with mock.patch.object(mod, "_request", return_value=(503, None, "u", False)) as req, \
                mock.patch.object(mod.time, "sleep"):
            self.assertEqual(mod.check("u")[0], 503)
            self.assertEqual(req.call_count, 3)

    def test_no_retry_on_404(self):
        with mock.patch.object(mod, "_request", return_value=(404, None, "u", False)) as req, \
                mock.patch.object(mod.time, "sleep") as sleep:
            self.assertEqual(mod.check("u")[0], 404)
            self.assertEqual(req.call_count, 1)
            sleep.assert_not_called()

    def test_retries_network_error(self):
        with mock.patch.object(
            mod, "_request", side_effect=[(None, "timeout", "u", False), (200, None, "u", False)]
        ) as req, mock.patch.object(mod.time, "sleep"):
            self.assertEqual(mod.check("u")[0], 200)
            self.assertEqual(req.call_count, 2)


if __name__ == "__main__":
    unittest.main()
