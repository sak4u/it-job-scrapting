"""Test configuration: unit tests never touch the development database."""
from __future__ import annotations

import os

os.environ.setdefault("MONGO_DB_NAME", "jmit_test")
os.environ.setdefault("API_KEY", "test-engine-key")
os.environ.setdefault("LIVE_SOURCES", "tanitjobs,keejob")
