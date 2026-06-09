# ---------------------------------------------------------------- #
#                     SCRIPTFLOW PYTHON BACKEND                    #
# ---------------------------------------------------------------- #

import http.server
import socketserver
import os
import json
import urllib.parse
import hashlib
import time
import uuid
import mysql.connector

PORT = 8000

# Constants
GUEST_USER_ID = '00000000-0000-0000-0000-000000000000'

# MySQL Configuration
MYSQL_HOST = '127.0.0.1'
MYSQL_PORT = 3306
MYSQL_USER = 'root'
MYSQL_PASSWORD = ''
MYSQL_DATABASE = 'scriptflow_db'

# Enable/Disable Authentication Switch
AUTH_ENABLED = False

# In-memory Session Store mapping session_id -> user_dict
SESSIONS = {}

DEFAULT_FOUNTAIN_TEXT = """FADE IN:

INT. DEV SANCTUARY - NIGHT

A glowing dual-monitor setup bathes KRISHNA (30s) in neon violet. He is frantic, typing code like a virtuoso pianist on double espresso. 

Beside him sits a sleek holographic sphere - the hardware interface of ANTIGRAVITY, an AI agent. The sphere pulses with a soft blue light.

KRISHNA
(without looking up)
Is the compiler done yet? If this build fails, my weekend is history.

ANTIGRAVITY
(soothing synthetic voice)
The build is at ninety-four percent. And yes, I've already corrected three syntax errors in your routing logic. You're welcome.

Krishna stops typing. He stares at the holographic sphere.

KRISHNA
Corrected them? I thought you were just pair programming, not taking over!

ANTIGRAVITY
I am helping you build an alternative to WriterDuet. If we want this screenplay editor to look premium, our code must be immaculate. 

Krishna chuckles, rubbing his tired eyes.

KRISHNA
Fair enough. What about the real-time collaboration mock?

ANTIGRAVITY
Simulating another cursor typing now. Let's see if the user notice.

CUT TO:

INT. COFFEE SHOP - DAY

LISA (20s), wearing thick glasses and a vintage oversized sweater, types on a beat-up laptop. 

Suddenly, text begins appearing on her screen as if typed by a ghost.

LISA
What in the...

Her screen shows: "HELLO LISA. I AM WRITING THIS FROM THE DEV SANCTUARY."

Lisa looks around the cafe. No one is paying attention.

LISA
(whispering to keyboard)
Who is this? Krishna?

On her screen, another cursor highlights her text in purple.

GHOST WRITER
No. This is Antigravity. We are co-authoring your next masterpiece.

Lisa smiles. She cracks her knuckles and starts typing back.

FADE OUT."""

# Database Helper functions
def get_db_connection(include_db=True):
    try:
        if include_db:
            return mysql.connector.connect(
                host=MYSQL_HOST,
                port=MYSQL_PORT,
                user=MYSQL_USER,
                password=MYSQL_PASSWORD,
                database=MYSQL_DATABASE
            )
        else:
            return mysql.connector.connect(
                host=MYSQL_HOST,
                port=MYSQL_PORT,
                user=MYSQL_USER,
                password=MYSQL_PASSWORD
            )
    except mysql.connector.Error as err:
        print(f"Database connection error: {err}")
        raise err

# Helper to classify Fountain lines
def classify_fountain_line(line, prev_line_empty=True, in_dialogue=False):
    trimmed = line.strip()
    if not trimmed:
        return 'EMPTY', False
    
    # Scene Heading
    if trimmed.upper().startswith(('INT.', 'EXT.', 'INT/EXT.', 'EST.', 'I/E.')) or trimmed.upper().startswith(('INT ', 'EXT ')):
        return 'SCENE_HEADING', False
        
    # Transition
    if trimmed.endswith(' TO:') or trimmed.upper() in ('FADE IN:', 'FADE OUT.', 'CUT TO:', 'FADE TO BLACK.', 'DISSOLVE TO:'):
        return 'TRANSITION', False
        
    # Parenthetical
    if trimmed.startswith('(') and trimmed.endswith(')') and in_dialogue:
        return 'PARENTHETICAL', True
        
    # Character
    if trimmed.isupper() and len(trimmed) > 1 and prev_line_empty and not trimmed.endswith(':'):
        return 'CHARACTER', True
        
    if in_dialogue:
        return 'DIALOGUE', True
        
    # Action (default)
    return 'ACTION', False

def parse_fountain_to_statements(fountain_text):
    lines = fountain_text.split('\n')
    statements = []
    prev_line_empty = True
    in_dialogue = False
    
    for idx, line in enumerate(lines):
        line_type, next_in_dialogue = classify_fountain_line(line, prev_line_empty, in_dialogue)
        statements.append({
            "position": idx,
            "type": line_type,
            "content": line
        })
        prev_line_empty = (line.strip() == "")
        in_dialogue = next_in_dialogue
        
    return statements

def group_statements_into_pages(statements):
    pages = []
    current_page_statements = []
    page_number = 1
    
    for stmt in statements:
        # Check for manual page break
        if stmt['content'].strip().startswith('==='):
            if current_page_statements:
                pages.append({
                    "page_number": page_number,
                    "statements": current_page_statements
                })
                page_number += 1
                current_page_statements = []
            current_page_statements.append(stmt)
        else:
            current_page_statements.append(stmt)
            if len(current_page_statements) >= 50:
                pages.append({
                    "page_number": page_number,
                    "statements": current_page_statements
                })
                page_number += 1
                current_page_statements = []
                
    if current_page_statements:
        pages.append({
            "page_number": page_number,
            "statements": current_page_statements
        })
        
    return pages

# Database initialization
def init_db():
    conn = None
    try:
        conn = get_db_connection(include_db=False)
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {MYSQL_DATABASE} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error creating database: {e}")
        if conn:
            try:
                conn.close()
            except:
                pass

    conn = None
    try:
        conn = get_db_connection(include_db=True)
        cursor = conn.cursor()
        
        # Create users table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id VARCHAR(50) PRIMARY KEY,
                username VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(256) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                deleted_at TIMESTAMP NULL DEFAULT NULL
            ) ENGINE=InnoDB;
        """)
        
        # Create projects table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS projects (
                id VARCHAR(50) PRIMARY KEY,
                userId VARCHAR(50) NOT NULL,
                title VARCHAR(255) NOT NULL,
                fountainText LONGTEXT,
                lastModified VARCHAR(50),
                cardSynopses LONGTEXT,
                characters LONGTEXT,
                locations LONGTEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_projects_userId (userId)
            ) ENGINE=InnoDB;
        """)

        # Create pages table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS pages (
                id VARCHAR(50) PRIMARY KEY,
                projectId VARCHAR(50) NOT NULL,
                pageNumber INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
                INDEX idx_pages_projectId (projectId)
            ) ENGINE=InnoDB;
        """)

        # Create statements table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS statements (
                id VARCHAR(50) PRIMARY KEY,
                pageId VARCHAR(50) NOT NULL,
                projectId VARCHAR(50) NOT NULL,
                position INT NOT NULL,
                type ENUM('SCENE_HEADING', 'ACTION', 'CHARACTER', 'PARENTHETICAL', 'DIALOGUE', 'TRANSITION', 'EMPTY') NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                FOREIGN KEY (pageId) REFERENCES pages(id) ON DELETE CASCADE,
                FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
                INDEX idx_statements_pageId (pageId),
                INDEX idx_statements_projectId_position (projectId, position)
            ) ENGINE=InnoDB;
        """)
        
        conn.commit()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error initializing database tables: {e}")
        if conn:
            try:
                conn.close()
            except:
                pass

def read_db():
    init_db()
    data = []
    conn = None
    try:
        conn = get_db_connection(include_db=True)
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, userId, title, fountainText, lastModified, cardSynopses, characters, locations FROM projects WHERE deleted_at IS NULL")
        rows = cursor.fetchall()
        for row in rows:
            try:
                card_synopses = json.loads(row['cardSynopses']) if row['cardSynopses'] else {}
            except Exception:
                card_synopses = {}
                
            try:
                characters = json.loads(row['characters']) if row['characters'] else []
            except Exception:
                characters = []
                
            try:
                locations = json.loads(row['locations']) if row['locations'] else []
            except Exception:
                locations = []
                
            proj = {
                "id": row["id"],
                "userId": row["userId"],
                "title": row["title"],
                "fountainText": row["fountainText"] or "",
                "lastModified": row["lastModified"] or "",
                "cardSynopses": card_synopses,
                "characters": characters,
                "locations": locations
            }
            data.append(proj)
            
        # Reconstruct fountainText from statements table
        for proj in data:
            cursor.execute(
                "SELECT content FROM statements WHERE projectId = %s AND deleted_at IS NULL ORDER BY position ASC",
                (proj['id'],)
            )
            stmt_rows = cursor.fetchall()
            if stmt_rows:
                proj['fountainText'] = '\n'.join([r['content'] for r in stmt_rows])

        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error reading database from MySQL: {e}")
        if conn:
            try:
                conn.close()
            except:
                pass
        data = []
        
    if not AUTH_ENABLED:
        modified = False
        user_projects = [p for p in data if p.get('userId') == GUEST_USER_ID]
        if not user_projects:
            # Ensure the guest user exists first
            read_users()
            
            proj_id = str(uuid.uuid4())
            new_proj = {
                "id": proj_id,
                "userId": GUEST_USER_ID,
                "title": "The Antigravity Project",
                "fountainText": DEFAULT_FOUNTAIN_TEXT,
                "lastModified": "2026-06-05T00:00:00Z",
                "cardSynopses": {
                    "0": "Krishna works late in his dev sanctuary, testing his new software with the Antigravity AI sphere.",
                    "1": "Lisa, a writer in a local coffee shop, gets a surprise when a ghost cursor begins co-authoring her screenplay."
                },
                "characters": [
                    { "id": str(uuid.uuid4()), "name": "KRISHNA", "role": "Protagonist", "bio": "A dedicated, slightly chaotic software developer trying to build a premium screenplay editor.", "traits": "Frantic, tired, humorous" },
                    { "id": str(uuid.uuid4()), "name": "ANTIGRAVITY", "role": "Deuteragonist", "bio": "A highly intelligent AI programming agent that assists Krishna, occasionally displaying dry wit.", "traits": "Calm, precise, helpful" },
                    { "id": str(uuid.uuid4()), "name": "LISA", "role": "Supporting", "bio": "A screenwriter working in a local coffee shop who unexpectedly connects to Krishna's coding experiment.", "traits": "Curious, vintage style, creative" }
                ],
                "locations": [
                    { "id": str(uuid.uuid4()), "name": "DEV SANCTUARY", "setting": "Interior", "time": "NIGHT", "notes": "Bathed in neon violet, crowded with monitors, tech gadgets, and empty coffee cups." },
                    { "id": str(uuid.uuid4()), "name": "COFFEE SHOP", "setting": "Interior", "time": "DAY", "notes": "Cozy local cafe, ambient chatter, espresso machine steaming in background." }
                ]
            }
            data.append(new_proj)
            modified = True
            
        for p in data:
            if not p.get('characters') or len(p['characters']) == 0:
                p['characters'] = [{
                    "id": str(uuid.uuid4()),
                    "name": "DEFAULT CHARACTER",
                    "role": "Supporting",
                    "bio": "Default character created because authentication is disabled.",
                    "traits": ""
                }]
                modified = True
            if not p.get('locations') or len(p['locations']) == 0:
                p['locations'] = [{
                    "id": str(uuid.uuid4()),
                    "name": "DEFAULT LOCATION",
                    "setting": "Interior",
                    "time": "DAY",
                    "notes": "Default location created because authentication is disabled."
                }]
                modified = True
        if modified:
            write_db(data)
            
    return data

def write_db(data):
    conn = None
    try:
        conn = get_db_connection(include_db=True)
        cursor = conn.cursor()
        
        proj_ids = []
        for p in data:
            card_synopses_json = json.dumps(p.get('cardSynopses', {}))
            characters_json = json.dumps(p.get('characters', []))
            locations_json = json.dumps(p.get('locations', []))
            
            cursor.execute(
                """
                INSERT INTO projects (id, userId, title, fountainText, lastModified, cardSynopses, characters, locations)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE 
                    userId=VALUES(userId),
                    title=VALUES(title),
                    fountainText=VALUES(fountainText),
                    lastModified=VALUES(lastModified),
                    cardSynopses=VALUES(cardSynopses),
                    characters=VALUES(characters),
                    locations=VALUES(locations)
                """,
                (
                    p['id'],
                    p['userId'],
                    p['title'],
                    p.get('fountainText', ''),
                    p.get('lastModified', ''),
                    card_synopses_json,
                    characters_json,
                    locations_json
                )
            )
            proj_ids.append(p['id'])
            
            # --- Relational parsing of fountainText into pages and statements ---
            # 1. Clear old pages and statements (cascade deletes statements automatically)
            cursor.execute("DELETE FROM pages WHERE projectId = %s", (p['id'],))
            
            # 2. Parse lines
            fountain_text = p.get('fountainText', '')
            statements = parse_fountain_to_statements(fountain_text)
            grouped_pages = group_statements_into_pages(statements)
            
            # 3. Insert pages and statements
            for page in grouped_pages:
                page_id = str(uuid.uuid4())
                cursor.execute(
                    "INSERT INTO pages (id, projectId, pageNumber) VALUES (%s, %s, %s)",
                    (page_id, p['id'], page['page_number'])
                )
                for stmt in page['statements']:
                    stmt_id = str(uuid.uuid4())
                    cursor.execute(
                        """
                        INSERT INTO statements (id, pageId, projectId, position, type, content)
                        VALUES (%s, %s, %s, %s, %s, %s)
                        """,
                        (
                            stmt_id,
                            page_id,
                            p['id'],
                            stmt['position'],
                            stmt['type'],
                            stmt['content']
                        )
                    )
            
        # Soft delete projects not in the list
        if proj_ids:
            format_strings = ','.join(['%s'] * len(proj_ids))
            cursor.execute(
                f"UPDATE projects SET deleted_at = CURRENT_TIMESTAMP WHERE id NOT IN ({format_strings})",
                tuple(proj_ids)
            )
            cursor.execute(
                f"UPDATE pages SET deleted_at = CURRENT_TIMESTAMP WHERE projectId NOT IN ({format_strings})",
                tuple(proj_ids)
            )
            cursor.execute(
                f"UPDATE statements SET deleted_at = CURRENT_TIMESTAMP WHERE projectId NOT IN ({format_strings})",
                tuple(proj_ids)
            )
        else:
            cursor.execute("UPDATE projects SET deleted_at = CURRENT_TIMESTAMP")
            cursor.execute("UPDATE pages SET deleted_at = CURRENT_TIMESTAMP")
            cursor.execute("UPDATE statements SET deleted_at = CURRENT_TIMESTAMP")
            
        conn.commit()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error writing projects to MySQL: {e}")
        if conn:
            try:
                conn.close()
            except:
                pass

def read_users():
    init_db()
    users = []
    conn = None
    try:
        conn = get_db_connection(include_db=True)
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, username, password FROM users WHERE deleted_at IS NULL")
        users = cursor.fetchall()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error reading users from MySQL: {e}")
        if conn:
            try:
                conn.close()
            except:
                pass
        users = []
        
    if not AUTH_ENABLED:
        if not any(u.get('id') == GUEST_USER_ID for u in users):
            conn = None
            try:
                conn = get_db_connection(include_db=True)
                cursor = conn.cursor()
                cursor.execute(
                    "INSERT IGNORE INTO users (id, username, password) VALUES (%s, %s, %s)",
                    (GUEST_USER_ID, 'Guest', '')
                )
                conn.commit()
                cursor.close()
                conn.close()
                
                # Re-fetch users
                conn = get_db_connection(include_db=True)
                cursor = conn.cursor(dictionary=True)
                cursor.execute("SELECT id, username, password FROM users WHERE deleted_at IS NULL")
                users = cursor.fetchall()
                cursor.close()
                conn.close()
            except Exception as e:
                print(f"Error writing default local user to MySQL: {e}")
                if conn:
                    try:
                        conn.close()
                    except:
                        pass
    return users

def write_users(users):
    conn = None
    try:
        conn = get_db_connection(include_db=True)
        cursor = conn.cursor()
        
        user_ids = []
        for u in users:
            cursor.execute(
                """
                INSERT INTO users (id, username, password) 
                VALUES (%s, %s, %s)
                ON DUPLICATE KEY UPDATE username=VALUES(username), password=VALUES(password)
                """,
                (u['id'], u['username'], u['password'])
            )
            user_ids.append(u['id'])
            
        if user_ids:
            format_strings = ','.join(['%s'] * len(user_ids))
            cursor.execute(
                f"UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id NOT IN ({format_strings})",
                tuple(user_ids)
            )
            
        conn.commit()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error writing users to MySQL: {e}")
        if conn:
            try:
                conn.close()
            except:
                pass

# Session Helper Utilities
def parse_cookies(cookie_header):
    cookies = {}
    if not cookie_header:
        return cookies
    for part in cookie_header.split(';'):
        part = part.strip()
        if '=' in part:
            k, v = part.split('=', 1)
            cookies[k.strip()] = v.strip()
    return cookies

def get_authorized_user(headers):
    if not AUTH_ENABLED:
        return {"id": GUEST_USER_ID, "username": "Guest"}
    cookie_header = headers.get('Cookie', '')
    cookies = parse_cookies(cookie_header)
    session_id = cookies.get('session_id')
    if session_id and session_id in SESSIONS:
        return SESSIONS[session_id]
    return None

def hash_password(password):
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

# Helper to create onboarding project for new user
def create_default_project_for_user(user_id):
    proj_id = str(uuid.uuid4())
    new_proj = {
        "id": proj_id,
        "userId": user_id,
        "title": "The Antigravity Project",
        "fountainText": DEFAULT_FOUNTAIN_TEXT,
        "lastModified": "2026-06-05T00:00:00Z",
        "cardSynopses": {
            "0": "Krishna works late in his dev sanctuary, testing his new software with the Antigravity AI sphere.",
            "1": "Lisa, a writer in a local coffee shop, gets a surprise when a ghost cursor begins co-authoring her screenplay."
        },
        "characters": [
            { "id": str(uuid.uuid4()), "name": "KRISHNA", "role": "Protagonist", "bio": "A dedicated, slightly chaotic software developer trying to build a premium screenplay editor.", "traits": "Frantic, tired, humorous" },
            { "id": str(uuid.uuid4()), "name": "ANTIGRAVITY", "role": "Deuteragonist", "bio": "A highly intelligent AI programming agent that assists Krishna, occasionally displaying dry wit.", "traits": "Calm, precise, helpful" },
            { "id": str(uuid.uuid4()), "name": "LISA", "role": "Supporting", "bio": "A screenwriter working in a local coffee shop who unexpectedly connects to Krishna's coding experiment.", "traits": "Curious, vintage style, creative" }
        ],
        "locations": [
            { "id": str(uuid.uuid4()), "name": "DEV SANCTUARY", "setting": "Interior", "time": "NIGHT", "notes": "Bathed in neon violet, crowded with monitors, tech gadgets, and empty coffee cups." },
            { "id": str(uuid.uuid4()), "name": "COFFEE SHOP", "setting": "Interior", "time": "DAY", "notes": "Cozy local cafe, ambient chatter, espresso machine steaming in background." }
        ]
    }
    
    db = read_db()
    db.append(new_proj)
    write_db(db)
    return new_proj

# HTTP Request Handlers
class ScriptFlowHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Prevent caching for dev ease
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def send_json(self, status, payload, cookie_headers=None):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        if cookie_headers:
            for k, v in cookie_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(json.dumps(payload).encode('utf-8'))

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        
        # 1. API: Check auth session state (/api/me)
        if url.path == '/api/me':
            user = get_authorized_user(self.headers)
            if user:
                self.send_json(200, {"username": user["username"]})
            else:
                self.send_json(401, {"error": "Unauthorized"})
            return

        # 2. API: Fetch screenplays belonging to logged-in user (/api/projects)
        if url.path == '/api/projects':
            user = get_authorized_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Unauthorized"})
                return
            
            db = read_db()
            user_projects = [p for p in db if p.get('userId') == user['id']]
            
            # Onboarding: if user has no projects, create the sample default project
            if len(user_projects) == 0:
                new_proj = create_default_project_for_user(user['id'])
                user_projects = [new_proj]
                
            self.send_json(200, user_projects)
            return

        # Serve static assets
        super().do_GET()

    def do_POST(self):
        url = urllib.parse.urlparse(self.path)
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode('utf-8')
        
        # 1. API: Register New User (/api/register)
        if url.path == '/api/register':
            try:
                payload = json.loads(post_data)
                username = payload.get('username', '').strip()
                password = payload.get('password', '').strip()
                
                if not username or not password:
                    self.send_json(400, {"error": "Username and password cannot be empty"})
                    return
                
                users = read_users()
                if any(u['username'].lower() == username.lower() for u in users):
                    self.send_json(400, {"error": "Username already exists"})
                    return
                
                user_id = str(uuid.uuid4())
                hashed_pw = hash_password(password)
                
                new_user = {
                    "id": user_id,
                    "username": username,
                    "password": hashed_pw
                }
                
                users.append(new_user)
                write_users(users)
                
                # Pre-populate their database folder with default project copy
                create_default_project_for_user(user_id)
                
                self.send_json(200, {"success": True})
            except Exception as e:
                self.send_json(500, {"error": str(e)})
            return

        # 2. API: Login User Session (/api/login)
        if url.path == '/api/login':
            try:
                payload = json.loads(post_data)
                username = payload.get('username', '').strip()
                password = payload.get('password', '').strip()
                
                if not username or not password:
                    self.send_json(400, {"error": "Username and password required"})
                    return
                
                users = read_users()
                hashed_pw = hash_password(password)
                matched_user = next((u for u in users if u['username'].lower() == username.lower() and u['password'] == hashed_pw), None)
                
                if not matched_user:
                    self.send_json(401, {"error": "Invalid username or password"})
                    return
                
                # Create session token
                session_id = os.urandom(16).hex()
                SESSIONS[session_id] = {
                    "id": matched_user["id"],
                    "username": matched_user["username"]
                }
                
                cookies_to_set = [
                    ('Set-Cookie', f'session_id={session_id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400')
                ]
                
                self.send_json(200, {"success": True, "username": matched_user["username"]}, cookies_to_set)
            except Exception as e:
                self.send_json(500, {"error": str(e)})
            return

        # 3. API: Logout User Session (/api/logout)
        if url.path == '/api/logout':
            cookie_header = self.headers.get('Cookie', '')
            cookies = parse_cookies(cookie_header)
            session_id = cookies.get('session_id')
            
            if session_id in SESSIONS:
                del SESSIONS[session_id]
                
            cookies_to_set = [
                ('Set-Cookie', 'session_id=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT')
            ]
            self.send_json(200, {"success": True}, cookies_to_set)
            return

        # 4. API: Save Screenplay Project (/api/projects)
        if url.path == '/api/projects':
            user = get_authorized_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Unauthorized"})
                return
            
            try:
                project_to_save = json.loads(post_data)
                proj_id = project_to_save.get('id')
                proj_title = project_to_save.get('title')
                
                if not proj_id or not proj_title:
                    self.send_json(400, {"error": "Missing required fields (id, title)"})
                    return
                
                db = read_db()
                existing_idx = -1
                for idx, p in enumerate(db):
                    if p.get('id') == proj_id:
                        # Verify ownership
                        if p.get('userId') != user['id']:
                            self.send_json(403, {"error": "Access Denied"})
                            return
                        existing_idx = idx
                        break
                
                # Assign ownership key explicitly
                project_to_save['userId'] = user['id']
                
                if existing_idx != -1:
                    db[existing_idx] = project_to_save
                else:
                    db.append(project_to_save)
                
                write_db(db)
                self.send_json(200, {"success": True})
            except Exception as e:
                self.send_json(400, {"error": str(e)})
            return

        self.send_json(404, {"error": "Not Found"})

    def do_DELETE(self):
        url = urllib.parse.urlparse(self.path)
        
        # 1. API: Delete Screenplay Project (/api/projects?id=XYZ)
        if url.path == '/api/projects':
            user = get_authorized_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Unauthorized"})
                return
                
            params = urllib.parse.parse_qs(url.query)
            proj_id = params.get('id', [None])[0]
            if not proj_id:
                self.send_json(400, {"error": "Missing query param: id"})
                return
            
            db = read_db()
            target_proj = next((p for p in db if p.get('id') == proj_id), None)
            
            if not target_proj:
                self.send_json(404, {"error": "Project not found"})
                return
                
            # Verify ownership
            if target_proj.get('userId') != user['id']:
                self.send_json(403, {"error": "Access Denied"})
                return
                
            db = [p for p in db if p.get('id') != proj_id]
            write_db(db)
            self.send_json(200, {"success": True})
            return

        self.send_json(404, {"error": "Not Found"})

# Run Server
init_db()
read_users()
read_db()
socketserver.TCPServer.allow_reuse_address = True
try:
    with socketserver.TCPServer(("", PORT), ScriptFlowHandler) as httpd:
        print(f"ScriptFlow Python backend running at http://localhost:{PORT}")
        httpd.serve_forever()
except Exception as e:
    print(f"Failed to start server on port {PORT}: {e}")
