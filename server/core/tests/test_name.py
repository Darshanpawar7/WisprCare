"""The name WisprCare is said "whisper care": speech-to-text may spell it either way, in either script."""

import pytest

from brain.brain import CALL_EN, generic_play
from context.engine import fold
from core.name import NAME
from experts import actions, runtime

SPELLINGS = ["WisprCare", "Wispr Care", "whisper care", "Whisper-Care", "wisper care", "विस्पर केयर", "व्हिस्पर केयर", "विस्परकेयर"]


@pytest.mark.parametrize("said", SPELLINGS)
def test_every_spelling_is_the_name(said):
    assert NAME.sub("", f"नमस्ते {said}") == "नमस्ते "
    assert fold(f"thank you {said}") == fold("thank you WisprCare")


@pytest.mark.parametrize("said", ["skin care videos", "take care", "a careful whisper", "whisper to Ravi", "बालों की केयर"])
def test_ordinary_words_are_not_the_name(said):
    assert not NAME.search(said)


def test_a_call_that_starts_with_the_name_is_still_a_call():
    assert CALL_EN.match("Whisper Care, call Ravi").group(1) == "Ravi"
    assert CALL_EN.match("WisprCare please call Ravi").group(1) == "Ravi"


def test_the_name_is_not_something_to_search_for():
    assert generic_play("WisprCare play it")
    assert generic_play("whisper care, play the video")
    assert not generic_play("play skin care videos")
    card = runtime.load_card("youtube")
    assert actions.build_query(card, "whisper care play skin care tips", []) == "skin care tips"


def test_it_does_not_talk_about_itself_in_the_third_person():
    for said in ("विस्पर केयर", "व्हिस्पर केयर"):
        assert runtime.fix_her_voice(f"{said} अभी परिवार को अलर्ट कर रहा है।", "माँ") == "मैं अभी परिवार को अलर्ट कर रहा हूँ।"
