#!/usr/bin/env python3
"""Takes in the flights that the beta of Einheit Eins sends (flug.js) and keeps them in SQLite. Only the standard library.

  flug.py serve     listens on 127.0.0.1 only, Apache passes /flug on (SPIELVERLAEUFE.md)
  flug.py export    all flights as lines of JSON, for auswerten.mjs; /flug/export gives the same to whoever knows the token
  flug.py stand     how many there are

Installed by hand, never replaced by an automatic update. Nothing about the sender is kept: no address, no browser, no time of day.
There is no limit per address on purpose, that would mean remembering addresses: whoever floods it only spoils the day (PER_DAY), and never fills the disk (FULL).
"""
import hashlib, hmac, json, os, re, sqlite3, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs

DB = os.environ.get('FLUG_DB', '/var/lib/einheit-eins/flug.db')
PORT = int(os.environ.get('FLUG_PORT', '8418'))
FROM = os.environ.get('FLUG_FROM', 'https://sxxs.github.io https://nurnochdreikerne.de').split()  # pages that may send
KEEP = int(os.environ.get('FLUG_DAYS', '180'))                        # days until a flight is deleted
LONGEST, PER_DAY, MOST = 64_000, 5_000, 200_000                        # bytes of a message, new flights a day, flights altogether
FULL = int(os.environ.get('FLUG_FULL', '500000000'))                    # bytes of all flights together: a flood must not fill the disk
WITHIN, TOGETHER = 15, 50                                             # seconds for a message to arrive, messages at the same time
PATH = '/flug'
TOKEN = os.environ.get('FLUG_TOKEN', '/etc/einheit-eins/token.sha256')  # only the hash of the token; no file: nobody gets anything

TEXT = {'run': r'[0-9a-z]{12}', 'version': r'\d{1,3}\.\d{1,3}\.\d{1,3}', 'mission': r'[hp]?[1-9]\d?', 'map': r'[0-9a-z]{1,8}',
        'end': r'win|caught|trap|quit', 'steering': r'stelle|drohne'}
MAYBE = {'screen': r'(handy|tablet|rechner)-(hoch|quer)'}                # since 2.20.2, pages that are still open send without it
NUMBER = {'flight': 100_000, 'ticks': 5_000_000, 'rules': 100}
WORDS = {'cloak', 'wake', 'swap', 'use', 'mercy', 'strict', 'rest', 'past'}

def whole(n, most):
    return type(n) is int and 0 <= n <= most

def move(m, ticks):
    """[tick, x, y], or [tick, word, number or nothing]. At a lock: the PIN of the mission, or nothing if it was closed again."""
    if type(m) is not list or len(m) != 3 or not whole(m[0], ticks):
        return False
    if m[1] == 'pin':
        return type(m[2]) is str and re.fullmatch(r'(\d{3})?', m[2], re.ASCII) is not None
    return (whole(m[1], 1000) or type(m[1]) is str and m[1] in WORDS) and (m[2] is None or whole(m[2], 5000))

def valid(o):
    """Exactly the known fields, each in its form: free text can never get in."""
    if type(o) is not dict or set(o) - set(MAYBE) != {*TEXT, *NUMBER, 'moves'}:
        return False
    if not all(type(o[k]) is str and re.fullmatch(p, o[k], re.ASCII) for k, p in {**TEXT, **MAYBE}.items() if k in TEXT or k in o):
        return False
    if not all(whole(o[k], n) for k, n in NUMBER.items()) or type(o['moves']) is not list:
        return False
    return all(move(m, o['ticks']) for m in o['moves'])

def opened(path=DB):
    db = sqlite3.connect(path, check_same_thread=False, timeout=10)
    db.execute('pragma journal_mode=wal')
    db.execute('pragma secure_delete=on')
    db.execute('''create table if not exists flug (id integer primary key, day text not null, run text not null, flight integer not null,
      version text not null, mission text not null, map text not null, end text not null, ticks integer not null, rules integer not null,
      steering text not null, moves text not null, screen text, unique(run, flight))''')
    if 'screen' not in [c[1] for c in db.execute('pragma table_info(flug)')]:
        db.execute('alter table flug add column screen text')
    db.commit()
    return db

def reading():
    return sqlite3.connect('file:' + DB + '?mode=ro', uri=True, timeout=10)

def flights(db, missions=()):
    """Lines of JSON, all or only those of some missions."""
    db.row_factory = sqlite3.Row
    where = ' where mission in (%s)' % ','.join('?' * len(missions)) if missions else ''
    for row in db.execute('select * from flug' + where + ' order by id', missions):
        yield json.dumps({**dict(row), 'moves': json.loads(row['moves'])}, separators=(',', ':')) + '\n'

def known(header):
    """Read anew every time: a new token needs no restart."""
    try:
        with open(TOKEN, encoding='ascii') as f:
            right = f.read().strip()
    except (OSError, ValueError):
        return False
    kind, _, token = (header or '').partition(' ')
    return kind == 'Bearer' and len(right) == 64 and hmac.compare_digest(hashlib.sha256(token.strip().encode()).hexdigest(), right)

class Store:
    def __init__(self):
        self.db, self.lock, self.day, self.new = opened(), threading.Lock(), '', 0
        self.tidy()

    def tidy(self):
        """Once a day, also on days when nobody plays."""
        today = time.strftime('%Y-%m-%d', time.gmtime())
        with self.lock:
            if today == self.day:
                return
            with self.db:
                self.db.execute('delete from flug where day < ?', (time.strftime('%Y-%m-%d', time.gmtime(time.time() - KEEP * 86400)),))
            self.db.execute('pragma wal_checkpoint(truncate)')
            self.day = today
            self.new = self.db.execute('select count(*) from flug where day = ?', (today,)).fetchone()[0]

    def add(self, o):
        self.tidy()
        with self.lock, self.db:
            known = self.db.execute('select 1 from flug where run = ? and flight = ?', (o['run'], o['flight'])).fetchone()
            if not known and (self.new >= PER_DAY or self.db.execute('select count(*) from flug').fetchone()[0] >= MOST):
                return False
            pages, free, size = (self.db.execute('pragma ' + p).fetchone()[0] for p in ('page_count', 'freelist_count', 'page_size'))
            if (pages - free) * size >= FULL:  # also for a flight that is known, it may grow
                return False
            # A page that is hidden sends what it has; what comes later about the same flight replaces it, never the other way round.
            self.db.execute('''insert into flug (day, run, flight, version, mission, map, end, ticks, rules, steering, moves, screen)
              values (:day, :run, :flight, :version, :mission, :map, :end, :ticks, :rules, :steering, :moves, :screen)
              on conflict (run, flight) do update set end = excluded.end, ticks = excluded.ticks, moves = excluded.moves, screen = excluded.screen
              where flug.end = 'quit' and excluded.ticks >= flug.ticks and excluded.mission = flug.mission and excluded.map = flug.map''',
                            {'screen': None, **o, 'day': self.day, 'moves': json.dumps(o['moves'], separators=(',', ':'))})
            self.new += not known
            return True

class Handler(BaseHTTPRequestHandler):
    timeout = 15
    store = None

    def answer(self, code, text=b''):
        self.send_response_only(code)
        if text:
            self.send_header('Content-Type', 'application/json')
        if code != 204:
            self.send_header('Content-Length', str(len(text)))
        self.send_header('Cache-Control', 'no-store')
        if self.headers.get('Origin') in FROM:
            self.send_header('Access-Control-Allow-Origin', self.headers['Origin'])
        self.send_header('Connection', 'close')
        self.end_headers()
        self.wfile.write(text)
        self.close_connection = True

    def body(self, left):
        """Whoever sends a byte now and then must not keep the place."""
        end, parts = time.monotonic() + WITHIN, []
        while left:
            rest = end - time.monotonic()
            if rest <= 0:
                raise TimeoutError
            self.connection.settimeout(rest)
            part = self.rfile.read1(min(left, 65536))
            if not part:
                raise ValueError
            parts.append(part)
            left -= len(part)
        return b''.join(parts)

    def do_GET(self):
        path, _, query = self.path.partition('?')
        if path == PATH + '/export':
            return self.export(query)
        self.answer(200, b'{"flug": 1}') if self.path == PATH else self.answer(404)  # only to see that it runs

    def export(self, query):
        """/flug/export?mission=6,h6,p4 with the token in the header, never in the address: that one stands in the log."""
        if not known(self.headers.get('Authorization')):
            return self.answer(401)
        try:
            asked = parse_qs(query, keep_blank_values=True, strict_parsing=True, max_num_fields=1) if query else {}
        except ValueError:
            return self.answer(400)
        missions = asked['mission'][0].split(',') if 'mission' in asked else []
        if set(asked) - {'mission'} or len(missions) > 100 or not all(re.fullmatch(TEXT['mission'], m, re.ASCII) for m in missions):
            return self.answer(400)
        db = None
        try:
            db = reading()
            lines = flights(db, missions)
            line = next(lines, '')
        except sqlite3.Error as e:
            print('database:', type(e).__name__, file=sys.stderr, flush=True)
            return self.answer(503)
        else:
            self.send_response_only(200)
            self.send_header('Content-Type', 'application/x-ndjson')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Connection', 'close')
            self.end_headers()
            self.close_connection = True
            while line:  # one after the other, all of them together may be too much for the memory
                self.wfile.write(line.encode())
                line = next(lines, '')
            self.wfile.write(b'{"end":true}\n')  # without this line something is missing
        finally:
            if db:
                db.close()

    def do_POST(self):
        length = self.headers.get('Content-Length', '')
        if self.path != PATH:
            return self.answer(404)
        if self.headers.get('Origin') not in FROM:
            return self.answer(403)
        if not re.fullmatch(r'\d{1,9}', length, re.ASCII):
            return self.answer(411)
        if int(length) > LONGEST:
            return self.answer(413)
        try:
            o = json.loads(self.body(int(length)))
            good = valid(o)
        except TimeoutError:
            return self.answer(408)
        except (ValueError, RecursionError):
            good = False
        if not good:
            return self.answer(400)
        try:
            self.answer(204 if self.store.add(o) else 429)
        except sqlite3.Error as e:
            print('database:', type(e).__name__, file=sys.stderr, flush=True)
            self.answer(503)

    def log_message(self, *_):
        pass

class Server(ThreadingHTTPServer):
    daemon_threads, request_queue_size, places = True, 64, threading.Semaphore(TOGETHER)

    def process_request(self, request, client_address):
        if not self.places.acquire(blocking=False):
            return self.shutdown_request(request)
        try:
            super().process_request(request, client_address)
        except BaseException:  # no thread could be started
            self.places.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.places.release()

    def handle_error(self, *_):  # a closed connection is no news, and the original text names addresses
        e = sys.exc_info()[1]
        if not isinstance(e, OSError):
            print('request failed:', type(e).__name__, file=sys.stderr, flush=True)

def daily(store):
    while True:
        time.sleep(3600)
        try:
            store.tidy()
        except sqlite3.Error as e:
            print('database:', type(e).__name__, file=sys.stderr, flush=True)

def main():
    what = sys.argv[1] if len(sys.argv) == 2 else ''
    if what == 'serve':
        os.umask(0o077)
        Handler.store = Store()
        threading.Thread(target=daily, args=(Handler.store,), daemon=True).start()
        Server(('127.0.0.1', PORT), Handler).serve_forever()
    elif what in ('export', 'stand'):
        db = reading()
        if what == 'stand':
            print('%d Flüge, %d Sitzungen, %s bis %s' % db.execute("select count(*), count(distinct run), coalesce(min(day), '-'), coalesce(max(day), '-') from flug").fetchone())
        else:
            sys.stdout.writelines(flights(db))
    else:
        sys.exit(__doc__)

if __name__ == '__main__':
    main()
