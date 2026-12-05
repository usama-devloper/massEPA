import urllib.request
import json
req = urllib.request.Request("http://localhost:8000/api/audits")
# We don't have a token, but let's see if we get a 401. If we can get a token, we could query it.
