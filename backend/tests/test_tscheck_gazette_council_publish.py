"""Criterion: Imperial Gazette + Council publishing (dispatch create/delete), polls create/close/reopen/delete."""

COUNCIL_CODE = "122310"


def test_council_publishes_and_deletes_dispatch(client):
    r_create = client.post("/council/gazette", json={
        "code": COUNCIL_CODE, "headline": "tscheck: Dispatch Published By Suite",
        "date": "2025-01-15", "summary": "tscheck dispatch body for automated verification.",
    })
    assert r_create.status_code == 200, r_create.text
    dispatch = r_create.json()
    assert dispatch["number"].startswith("DISPATCH-")

    gazette = client.get("/gazette").json()
    assert any(d["id"] == dispatch["id"] for d in gazette)

    r_delete = client.post(f"/council/gazette/{dispatch['id']}/delete", json={"code": COUNCIL_CODE})
    assert r_delete.status_code == 200, r_delete.text

    gazette_after = client.get("/gazette").json()
    assert not any(d["id"] == dispatch["id"] for d in gazette_after)

    # Deleting again -> 404.
    r_delete2 = client.post(f"/council/gazette/{dispatch['id']}/delete", json={"code": COUNCIL_CODE})
    assert r_delete2.status_code == 404


def test_council_poll_create_close_reopen_delete(client):
    r_create = client.post("/council/polls", json={
        "code": COUNCIL_CODE, "question": "tscheck: favourite ceremonial hat?",
        "options": ["Tricorn", "Fez", "Crown"],
    })
    assert r_create.status_code == 200, r_create.text
    poll = r_create.json()
    assert poll["open"] is True
    assert len(poll["options"]) == 3

    polls = client.get("/polls").json()
    assert any(p["id"] == poll["id"] for p in polls)

    r_close = client.post(f"/council/polls/{poll['id']}/toggle", json={"code": COUNCIL_CODE})
    assert r_close.status_code == 200
    assert r_close.json()["open"] is False

    r_reopen = client.post(f"/council/polls/{poll['id']}/toggle", json={"code": COUNCIL_CODE})
    assert r_reopen.status_code == 200
    assert r_reopen.json()["open"] is True

    r_delete = client.post(f"/council/polls/{poll['id']}/delete", json={"code": COUNCIL_CODE})
    assert r_delete.status_code == 200

    polls_after = client.get("/polls").json()
    assert not any(p["id"] == poll["id"] for p in polls_after)


def test_council_endpoints_reject_bad_code(client):
    r = client.post("/council/gazette", json={"code": "WRONG", "headline": "x", "date": "2025-01-01", "summary": "y"})
    assert r.status_code == 401
    r2 = client.post("/council/polls", json={"code": "WRONG", "question": "tscheck bad code poll", "options": ["a", "b"]})
    assert r2.status_code == 401
