"""The assistant's name as her speech and the model's replies may spell it.

"Wispr" is said "whisper", so speech-to-text can write "whisper care" for it; Hindi writes it विस्पर केयर or
व्हिस्पर केयर. Anything that matches the name in text uses these patterns (Latin ones with re.I).
"""

import re

LATIN = r"\b(?:wispr|wisper|whisper)[\s-]?care\b"
HINDI = r"(?<![ऀ-ॿ])(?:विस्पर|व्हिस्पर)\s?केयर(?![ऀ-ॿ])"
NAME = re.compile(f"{LATIN}|{HINDI}", re.I)
