#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Seizure Watch - daily run.

  python run_daily.py            # real run: search the web, extract, analyse, write docs/
  python run_daily.py --demo     # offline demo with invented sample articles (separate database)
  python run_daily.py --reanalyse   # skip searching; just rebuild the analysis/report from stored data
"""
import argparse
import datetime as dt
import os
import sys
import time

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from swatch.lexicon import LANG_COUNTRY  # noqa: E402
from swatch import lexicon as L  # noqa: E402
from swatch import newcats  # noqa: E402
from swatch import db, collect, extract, analyze, report, translate, ner, verify  # noqa: E402


def log(*a):
    print(*a, flush=True)


# languages the word lists cannot read
TRANSLATE_FIRST = {"bg", "cs", "el", "fi", "he", "hr", "hu", "id", "it", "ja", "ko", "lt", "lv", "ms", "pl", "ro", "sl",
                   "sr", "th", "uk"}
START = time.monotonic()
# The workflow gives the whole job 75 minutes. Stop extracting after this many minutes so analysis, the
# board build and "Save results" still run; anything not reached is picked up again by the next run.
INGEST_BUDGET_MIN = float(os.environ.get("INGEST_BUDGET_MIN", "45"))
# Reading the articles (the slow, network-bound step) must be finished by this minute of the run, so that
# extraction (until INGEST_BUDGET_MIN) and the rest still fit. Articles not read keep headline + snippet.
FETCH_DEADLINE_MIN = float(os.environ.get("FETCH_DEADLINE_MIN", "33"))
# Extraction always gets at least this many minutes from its own start, even when searching and reading ran long.
# (On 2026-10-21..25 slow searching used the whole INGEST_BUDGET_MIN before extraction began, so 0 articles were stored.)
INGEST_MIN_MIN = float(os.environ.get("INGEST_MIN_MIN", "8"))


def fetch_budget_min(cap=None):
    """Minutes left for reading articles: until FETCH_DEADLINE_MIN of the run, never more than `cap`."""
    left = FETCH_DEADLINE_MIN - (time.monotonic() - START) / 60
    left = max(FETCH_MIN_MIN, left)   # slow searching must not squeeze reading down to ~1 minute (as on 2026-10-27/28)
    return min(left, cap) if cap else left


FETCH_MIN_MIN = float(os.environ.get("FETCH_MIN_MIN", "4"))


def fetch_isolated(items, resolve, budget_min):
    """Read the articles in a child process. On 2026-10-27 and 28 the interpreter died silently (no traceback)
    while reading, which lost the whole day's data. A crash in the child now only costs the full text: the
    articles keep headline + snippet and the run goes on to extraction, analysis and 'Save results'."""
    import json
    import subprocess
    import tempfile
    tmp = tempfile.mkdtemp(prefix="sw_fetch_")
    fin, fout = os.path.join(tmp, "in.json"), os.path.join(tmp, "out.json")
    with open(fin, "w", encoding="utf-8") as f:
        json.dump(items, f, default=str)
    cmd = [sys.executable, "-X", "faulthandler", os.path.abspath(__file__), "--fetch-child", fin, fout,
           str(budget_min), "1" if resolve else "0"]
    try:
        r = subprocess.run(cmd, timeout=budget_min * 60 + 180)
        code = r.returncode
    except subprocess.TimeoutExpired:
        code = "timeout"
    if code == 0 and os.path.exists(fout):
        try:
            with open(fout, encoding="utf-8") as f:
                return json.load(f)
        except Exception as exc:
            log(f"      reading step output unreadable ({type(exc).__name__}: {exc})")
    else:
        log(f"      ! article reading crashed or timed out (exit {code}); using headline + snippet for this run")
    for i in items:
        i["text"], i["text_mode"] = i.get("snippet", ""), "snippet"
    return items


def ingest(conn, items, is_demo=False):
    """Extract facts from each item and store. Returns (stored, relevant)."""
    stored = relevant = 0
    ner_hits = 0  # how many articles NER supplemented something the lexicon missed
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    t_ingest = time.monotonic()
    for n, it in enumerate(items):
        if (not is_demo and time.monotonic() - START > INGEST_BUDGET_MIN * 60
                and time.monotonic() - t_ingest > INGEST_MIN_MIN * 60):
            log(f"      time budget reached after {n} of {len(items)} articles; the rest are left for the next run")
            break
        if n and n % 50 == 0:
            conn.commit()  # keep progress even if the job is cut off
        try:
            # official-site headlines in a language the word lists cannot read are translated first,
            # and the facts are read from the English headline
            early = None
            if it.get("official") and it.get("lang") in TRANSLATE_FIRST:
                early = translate.to_english(it["title"], it.get("lang"))
                early = early if early and early != it["title"] else None
            rec = extract.extract(early or it["title"], "" if early else it.get("text", ""),
                                  it.get("source_country") or LANG_COUNTRY.get(it.get("lang")))
        except Exception as exc:  # one bad article must never stop the whole run
            log(f"      skipped one article ({type(exc).__name__}: {exc}): {str(it.get('title'))[:80]}")
            continue
        rec.update({
            "url": it["url"], "title": it["title"], "title_key": db.title_key(it["title"], it.get("source")),
            "source": it.get("source"), "published": it.get("published"), "fetched": now,
            "lang": it.get("lang"), "source_country": it.get("source_country"),
            "text_mode": it.get("text_mode", "snippet"), "is_demo": int(is_demo),
        })
        if rec.get("relevant"):
            # Translate now, while the article is relevant and about to be stored -
            # irrelevant items are skipped to avoid wasting calls on noise.
            rec["title_en"] = early or translate.to_english(rec["title"], rec.get("lang"))

            # NER runs only on the English translation (one lightweight model
            # for all 9 source languages) and only fills in what extract.py's
            # rule-based pass left empty - it never overrules a lexicon match.
            ents = ner.extract_entities(rec["title_en"])
            # Organisations found by NER are mostly police forces and agencies, not shipping lines, so they are
            # no longer stored as the shipping line (that polluted the repeat-link analysis).
            if not rec.get("seizure_country") and not rec.get("origin") and not rec.get("destination"):
                for cand in ents["places"]:
                    ctry = ner.resolve_country(cand)
                    if ctry:
                        rec["seizure_country"], rec["location_conf"] = ctry, "low"
                        break
            unresolved = [p for p in ents["places"] if not ner.resolve_country(p)]
            rec["ner_places"] = "; ".join(unresolved[:5]) or None
            if rec.get("ner_places"):
                ner_hits += 1
        art_id = db.insert_article(conn, rec)
        if art_id is None:
            continue
        stored += 1
        if rec["relevant"]:
            db.assign_event(conn, art_id)
            relevant += 1
    conn.commit()
    if ner_hits:
        log(f"      NER supplemented {ner_hits} article(s) (unrecognised place names logged to ner_places for review)")

    return stored, relevant


REREAD_SKIP = {"id", "url", "title", "title_key", "source", "published", "fetched", "lang", "is_demo", "event_id",
               "title_en", "ner_places", "relevant"}


def reread_snippets(conn, cfg, limit=60, days=3):
    """Reports stored from a headline and snippet only (the full-text reader was not working) get one more try:
    read the whole article now and fill in whatever the headline did not say (country, place, route, concealment...).
    Only empty fields are filled; nothing found earlier is overwritten. Each report is retried once."""
    cutoff = (dt.date.today() - dt.timedelta(days=days)).isoformat()
    rows = conn.execute("SELECT id, url, title, source, lang, source_country FROM articles WHERE relevant=1 AND text_mode='snippet' "
                        "AND COALESCE(published, fetched) >= ? ORDER BY COALESCE(published, fetched) DESC LIMIT ?", (cutoff, limit)).fetchall()
    if not rows:
        return 0, 0
    items = [{"url": r[1], "title": r[2], "snippet": "", "id": r[0], "lang": r[4], "source_country": r[5]} for r in rows]
    items = collect.fetch_all(items, cfg["run"]["resolve_google_links"], budget_min=fetch_budget_min(cap=4))
    cols = [c[1] for c in conn.execute("PRAGMA table_info(articles)")]
    done = 0
    for it in items:
        if it.get("text_mode") != "full":
            conn.execute("UPDATE articles SET text_mode='snippet-retried' WHERE id=?", (it["id"],))
            continue
        rec = extract.extract(it["title"], it["text"], it.get("source_country") or LANG_COUNTRY.get(it.get("lang")))
        if not rec.get("relevant"):
            conn.execute("UPDATE articles SET text_mode='full' WHERE id=?", (it["id"],))
            continue
        cur = dict(zip(cols, conn.execute("SELECT * FROM articles WHERE id=?", (it["id"],)).fetchone()))
        sets = {k: v for k, v in rec.items() if k in cols and k not in REREAD_SKIP and v not in (None, "", 0)
                and cur.get(k) in (None, "", 0, "Unknown")}
        if rec.get("seizure_country") and cur.get("location_conf") == "low" and not cur.get("seizure_place"):
            sets["location_conf"] = rec.get("location_conf")
        sets["text_mode"] = "full"
        conn.execute("UPDATE articles SET " + ", ".join(f"{k}=?" for k in sets) + " WHERE id=?", [*sets.values(), it["id"]])
        done += 1
    conn.commit()
    return done, len(items)


def _set_insider(conn, aid, on):
    r = conn.execute("SELECT mo_summary FROM articles WHERE id=?", (aid,)).fetchone()
    parts = [x for x in (r[0] or "").split(" | ") if x and x != "insider indicators"] if r else []
    if on:
        i = next((k for k, x in enumerate(parts) if x.startswith(("controlled delivery", "signs:"))), len(parts))
        parts.insert(i, "insider indicators")
    conn.execute("UPDATE articles SET insider=?, mo_summary=? WHERE id=?", (1 if on else 0, " | ".join(parts), aid))


def recheck_insiders(conn, cfg, limit=80):
    """The insider flag used to fire on routine arrests made BY customs staff. It now means an internal conspiracy (staff
    suspected, arrested, bribed or colluding). Reports flagged under the old rule are parked in meta('insider_recheck'),
    un-flagged, and re-read in full a batch at a time; the ones whose text passes the stricter rule get the flag back."""
    import json
    row = conn.execute("SELECT v FROM meta WHERE k='insider_recheck'").fetchone()
    if not row:
        if conn.execute("SELECT 1 FROM meta WHERE k='insider_recheck_done'").fetchone():
            return 0, 0
        ids = [r[0] for r in conn.execute("SELECT id FROM articles WHERE insider=1")]
        for r in conn.execute("SELECT id, title, title_en FROM articles WHERE insider=1").fetchall():
            if L.INSIDER.search(((r[1] or "") + " " + (r[2] or "")).lower()) and not (r[1] or "").lower().startswith("insider:"):
                ids.remove(r[0])          # the headline itself already shows a staff conspiracy: keep the flag
            else:
                _set_insider(conn, r[0], False)
        conn.execute("INSERT OR REPLACE INTO meta(k,v) VALUES('insider_recheck', ?)", (json.dumps(ids),))
        conn.commit()
        row = (json.dumps(ids),)
    ids = json.loads(row[0])
    batch, rest = ids[:limit], ids[limit:]
    if not batch:
        conn.execute("DELETE FROM meta WHERE k='insider_recheck'")
        conn.execute("INSERT OR REPLACE INTO meta(k,v) VALUES('insider_recheck_done','1')")
        conn.commit()
        return 0, 0
    q = ",".join("?" * len(batch))
    rows = conn.execute(f"SELECT id, url, title, lang, source_country FROM articles WHERE id IN ({q})", batch).fetchall()
    items = [{"url": r[1], "title": r[2], "snippet": "", "id": r[0], "lang": r[3], "source_country": r[4]} for r in rows]
    items = collect.fetch_all(items, cfg["run"]["resolve_google_links"], budget_min=fetch_budget_min(cap=4))
    back = 0
    for it in items:
        if it.get("text_mode") == "full" and L.INSIDER.search(L.norm(it["title"] + ". " + it["text"])):
            _set_insider(conn, it["id"], True)
            back += 1
    conn.execute("UPDATE meta SET v=? WHERE k='insider_recheck'", (json.dumps(rest),))
    conn.commit()
    return back, len(items)


def search_topics(conn, cfg, days, taken):
    """Search for the seven further categories and store what is found from the headline alone. The first time
    this runs it looks back backfill_days, taking the categories in turn so one busy topic cannot crowd out the rest."""
    spec = cfg["sources"].get("topic_search") or {}
    if not spec.get("enabled"):
        return 0
    first = not db.get_meta(conn, "topic_backfill")
    if first:
        days = max(days, spec.get("backfill_days", 30))
    cutoff = (dt.date.today() - dt.timedelta(days=days + 1)).isoformat()
    items = collect.prefilter(collect.collect_topics(cfg, days), cutoff)
    seen_urls, seen_titles = db.known_urls(conn) | taken, db.known_title_keys(conn, days)
    by_cat = {}
    for i in items:
        head = L.norm(i["title"])
        topic = newcats.classify(head) or (("", "CITES protected timber") if L.ANY_TIMBER.search(head) else None)
        if topic and i["url"] not in seen_urls and db.title_key(i["title"], i.get("source")) not in seen_titles:
            i["text"], i["text_mode"] = i.get("snippet", ""), "snippet"
            by_cat.setdefault(topic[1], []).append(i)
    cap = 520 if first else 170
    picked = []
    queues = list(by_cat.values())
    while queues and len(picked) < cap:
        for queue in list(queues):
            picked.append(queue.pop(0))
            if not queue:
                queues.remove(queue)
    stored, rel = ingest(conn, picked[:cap])
    log(f"      further categories: stored {stored}, of which {rel} are reports"
        + (" (first run: looked back " + str(days) + " days)" if first else ""))
    if items:                       # an empty search (refused or offline) is tried again next time
        db.set_meta(conn, "topic_backfill", "1")
    return rel


def fetch_child(argv):
    import json
    fin, fout, budget, resolve = argv
    with open(fin, encoding="utf-8") as f:
        items = json.load(f)
    items = collect.fetch_all(items, resolve == "1", budget_min=float(budget))
    with open(fout, "w", encoding="utf-8") as f:
        json.dump(items, f)
    return 0


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "--fetch-child":
        return fetch_child(sys.argv[2:])
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default=os.path.join(HERE, "config.yaml"))
    ap.add_argument("--demo", action="store_true", help="use invented sample articles (offline)")
    ap.add_argument("--reanalyse", action="store_true", help="skip collection, rebuild analysis from the database")
    ap.add_argument("--days", type=int, help="override lookback days (e.g. 30 for a first back-fill)")
    ap.add_argument("--out", default=os.path.join(HERE, "docs"))
    ap.add_argument("--send-bulletin", action="store_true", help="e-mail the weekly bulletin now (needs the mail secrets)")
    args = ap.parse_args()

    cfg = yaml.safe_load(open(args.config, encoding="utf-8"))
    db_path = os.path.join(HERE, "data", "demo.db" if args.demo else "seizure_watch.db")
    if args.demo and os.path.exists(db_path):
        os.remove(db_path)
    conn = db.connect(db_path)
    today = dt.date.today()

    if args.demo:
        items = __import__("swatch.demo", fromlist=["demo_articles"]).demo_articles(today)
        log(f"Demo mode: {len(items)} invented articles")
        stored, rel = ingest(conn, items, is_demo=True)
        log(f"Stored {stored}; {rel} look like seizure reports")
    elif not args.reanalyse:
        days = args.days or cfg["run"]["lookback_days"]
        log(f"[1/4] Searching the web (last {days} day(s))...")
        items = collect.collect(cfg, days)
        cutoff = (today - dt.timedelta(days=days + 1)).isoformat()
        items = collect.prefilter(items, cutoff)
        seen_urls, seen_titles = db.known_urls(conn), db.known_title_keys(conn, 30)
        new = [i for i in items if i["url"] not in seen_urls and db.title_key(i["title"], i.get("source")) not in seen_titles]
        new = new[: cfg["run"]["max_articles_per_run"]]
        log(f"      {len(items)} candidate headlines, {len(new)} new")
        try:
            added = search_topics(conn, cfg, days, {i["url"] for i in new})
        except Exception as exc:  # an extra: never stop the run
            added = 0
            log(f"      further-category search skipped ({type(exc).__name__}: {exc})")
        log("[2/4] Reading articles...")
        if cfg["run"]["fetch_full_text"]:
            new = fetch_isolated(new, cfg["run"]["resolve_google_links"], fetch_budget_min(cap=14))
        else:
            for i in new:
                i["text"], i["text_mode"] = i.get("snippet", ""), "snippet"
        log("[3/4] Extracting facts and storing...")
        stored, rel = ingest(conn, new)
        log(f"      stored {stored}, of which {rel} are seizure reports")

    log("[4/4] Analysing and building report...")
    site_langs = {e["site"]: e.get("lang", "en") for e in cfg["sources"].get("official_sites", {}).get("sites", [])
                  if isinstance(e, dict)}
    n_fx = db.fix_official_site_langs(conn, site_langs)
    if n_fx:
        log(f"      corrected language tag on {n_fx} older official-site headline(s)")
    n_bf = db.backfill_title_en(conn, translate.to_english)
    if n_bf:
        log(f"      attempted {n_bf} older headline(s) that predate this feature "
            f"({translate.stats['ok']} translated, {translate.stats['fail']} failed and kept as-is"
            + (f"; last error: {translate.stats['last_error']}" if translate.stats["fail"] else "") + ")")
    if not args.demo:
        try:
            got, tried = reread_snippets(conn, cfg)
            if tried:
                log(f"      re-read {got} of {tried} earlier headline-only report(s) in full")
        except Exception as exc:  # an extra: never stop the run
            log(f"      re-reading earlier reports skipped ({type(exc).__name__}: {exc})")
    try:
        back, tried = (0, 0) if args.demo else recheck_insiders(conn, cfg)
        if tried:
            log(f"      insider flag: re-read {tried} earlier report(s) in full, {back} show a staff conspiracy")
    except Exception as exc:  # an extra: never stop the run
        log(f"      insider re-check skipped ({type(exc).__name__}: {exc})")
    db.backfill_drug_types(conn, extract._nsa_type)
    db.recategorise_tobacco(conn)
    n_tc = db.add_topic_categories(conn, extract.extract, L.norm, newcats.classify)
    if n_tc:
        log(f"      moved {n_tc} stored report(s) into the further categories")
    n_tf = db.tighten_filters(conn, L.norm, L)
    if n_tf:
        log(f"      dropped {n_tf} stored report(s) under the stricter filters")
    n_tw = db.name_timber_species(conn, extract.extract, L.norm, L.TIMBER_PATTERNS)
    if n_tw:
        log(f"      named the CITES wood species on {n_tw} stored report(s)")
    n_loc = db.backfill_locations(conn, extract.locate)
    if n_loc:
        log(f"      found a country for {n_loc} earlier report(s) that had none")
    res = analyze.run(conn, cfg)
    if res is None:
        log("No seizure events stored yet - nothing to analyse. Try again after the first successful collection.")
        return 0
    db.save_alerts(conn, res["asof"].strftime("%Y-%m-%d"), res["alerts"])
    verifications = verify.load(os.path.join(HERE, "data", "verifications.csv"))
    out = report.write_all(res, args.out, cfg, demo=args.demo, verifications=verifications)
    log(f"Done. {out['events']} events in report, {out['alerts']} alerts.")
    bcfg = cfg.get("bulletin", {}) or {}
    if bcfg.get("enabled", True):
        from swatch import bulletin
        b = bulletin.build(res, cfg, args.out)
        log(f"Weekly bulletin written ({os.path.join(args.out, 'bulletin.html')}).")
        if not args.demo:
            last = db.get_meta(conn, "bulletin_sent")
            if args.send_bulletin or bulletin.is_due(last, today, bcfg.get("weekday", 0)):
                ok, msg = bulletin.send_email(b)
                log(f"Bulletin e-mail: {msg}")
                if ok:
                    db.set_meta(conn, "bulletin_sent", today.isoformat())
    log(f"Open: {os.path.join(args.out, 'index.html')}")
    for a in res["alerts"][:8]:
        log(f"  [{a['severity']:6}] {a['type']}: {a['title']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
