"""Criterion: Leaders claim profiles with a one-time code; code is single-use; unbind works.

Uses a real seeded leader profile (Hunter Michael) per briefing's explicit exception,
and UNBINDS it at the end to restore seed state.
"""

from .conftest import JESTER_B_USER_ID, account_lock, fresh_token_for

COUNCIL_CODE = "122310"


def _find_member(client, name):
    r = client.post("/council/members/list", json={"code": COUNCIL_CODE})
    assert r.status_code == 200, r.text
    for m in r.json():
        if m["name"] == name:
            return m
    raise AssertionError(f"seeded member {name} not found")


def test_claim_code_binds_profile_and_is_single_use(client):
    with account_lock(JESTER_B_USER_ID):
        target_name = "Hunter Michael"
        m = _find_member(client, target_name)

        # Safety: if a previous interrupted run left this profile bound, unbind first to restore seed state.
        if m.get("claimed"):
            client.post(f"/council/members/{m['id']}/unlink", json={"code": COUNCIL_CODE})
            m = _find_member(client, target_name)
        assert not m["claimed"], "seeded leader unexpectedly already claimed"

        r_issue = client.post(f"/council/members/{m['id']}/claim-code", json={"code": COUNCIL_CODE})
        assert r_issue.status_code == 200, r_issue.text
        code = r_issue.json()["claim_code"]
        assert code.startswith("NSIU-")

        try:
            token = fresh_token_for(JESTER_B_USER_ID)
            headers = {"Authorization": f"Bearer {token}"}

            # A signed-in account with no member claims it.
            r_claim = client.post("/me/claim", headers=headers, json={"claim_code": code})
            assert r_claim.status_code == 200, r_claim.text
            assert r_claim.json()["member"]["id"] == m["id"]
            assert r_claim.json()["member"]["name"] == target_name

            # Code reuse by the (now-bound) same account -> 409 already-bound.
            token2 = fresh_token_for(JESTER_B_USER_ID)
            r_reuse = client.post("/me/claim", headers={"Authorization": f"Bearer {token2}"}, json={"claim_code": code})
            assert r_reuse.status_code == 409, r_reuse.text
        finally:
            # Always unbind to restore the seeded profile to its original (unclaimed) state.
            r_unbind = client.post(f"/council/members/{m['id']}/unlink", json={"code": COUNCIL_CODE})
            assert r_unbind.status_code == 200, r_unbind.text
            restored = _find_member(client, target_name)
            assert not restored["claimed"]


def test_claim_code_unknown_rejected(client):
    with account_lock(JESTER_B_USER_ID):
        token = fresh_token_for(JESTER_B_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        r_claim = client.post("/me/claim", headers=headers, json={"claim_code": "NSIU-ZZZZZZ"})
        assert r_claim.status_code == 404, r_claim.text
