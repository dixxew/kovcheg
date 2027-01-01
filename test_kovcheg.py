import subprocess
import sys
import unittest
from pathlib import Path


class LaunchTest(unittest.TestCase):
    def test_greeting(self):
        result = subprocess.run(
            [sys.executable, Path(__file__).with_name("kovcheg.py")],
            check=True,
            capture_output=True,
            text=True,
            timeout=5,
        )
        self.assertIn("Ковчег", result.stdout)
        self.assertIn("аркологии", result.stdout)
