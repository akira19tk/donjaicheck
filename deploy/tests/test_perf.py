"""Offline tests for deploy/perf_summary.py (percentile and pass/fail rule)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from perf_summary import percentile, summarize  # noqa: E402


class PerfTest(unittest.TestCase):
    def test_nearest_rank(self):
        values = list(range(1, 101))
        self.assertEqual(percentile(values, 95), 95)
        self.assertEqual(percentile(values, 50), 50)
        self.assertEqual(percentile([7], 95), 7)

    def test_pass_rule(self):
        self.assertTrue(summarize([100] * 49 + [1000])['pass'])
        self.assertFalse(summarize([100] * 47 + [1500] * 3)['pass'])


if __name__ == '__main__':
    unittest.main()
