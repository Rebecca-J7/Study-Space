from unittest.mock import MagicMock, patch

from gspread.exceptions import SpreadsheetNotFound
from requests import Response

from src.storage.storage_handler import save_quiz_progress
from src.storage import storage_handler

VALID_SCORES = {
    "visual": 40,
    "auditory": 20,
    "reading": 15,
    "kinesthetic": 25
}


def mock_sheet(existing_ids=None):
    spreadsheet = MagicMock()
    spreadsheet.title = "StudySpaceResults"
    worksheet = MagicMock()
    worksheet.col_values.return_value = existing_ids or []
    return spreadsheet, worksheet


def test_save_success():
    spreadsheet, worksheet = mock_sheet()
    with patch.object(storage_handler, "_get_sheet", return_value=(spreadsheet, worksheet)):
        result = save_quiz_progress("session_test_001", VALID_SCORES)

    assert result["status"] == "success"
    assert result["id"] == "session_test_001"
    worksheet.append_row.assert_called_once()
    row = worksheet.append_row.call_args.args[0]
    assert row[:5] == ["session_test_001", 40, 20, 15, 25]
    assert row[5]


def test_save_duplicate():
    spreadsheet, worksheet = mock_sheet(["session_id", "session_dup_001"])
    with patch.object(storage_handler, "_get_sheet", return_value=(spreadsheet, worksheet)):
        result = save_quiz_progress("session_dup_001", VALID_SCORES)

    assert result["status"] == "exists"
    worksheet.append_row.assert_not_called()


def test_save_missing_fields():
    result = save_quiz_progress("session_bad_001", {"visual": 40})
    assert result["status"] == "error"


def test_missing_spreadsheet_returns_actionable_error(monkeypatch):
    response = Response()
    response.status_code = 200
    credentials = object()
    client = MagicMock()
    client.open.side_effect = SpreadsheetNotFound(response)
    monkeypatch.setenv("GOOGLE_SHEET_NAME", "StudySpaceResults")

    with patch.object(storage_handler, "_get_credentials", return_value=credentials):
        with patch.object(storage_handler.gspread, "authorize", return_value=client):
            result = save_quiz_progress("session_sheet_missing", VALID_SCORES)

    assert result["status"] == "error"
    assert "StudySpaceResults" in result["message"]
    assert "worksheet tab name" in result["message"]
    assert "share" in result["message"]


def test_get_credentials_uses_application_default_credentials(monkeypatch, tmp_path):
    monkeypatch.delenv("GOOGLE_APPLICATION_CREDENTIALS_JSON", raising=False)
    monkeypatch.setenv("SERVICE_ACCOUNT_FILE", str(tmp_path / "missing.json"))
    credentials = object()

    with patch("google.auth.default", return_value=(credentials, "project")) as default:
        assert storage_handler._get_credentials() is credentials

    default.assert_called_once_with(scopes=storage_handler.SCOPES)