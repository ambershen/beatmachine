# Beat Machine - Technical Architecture Document

## 1. Architecture Design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Web Audio API]
    B --> D[OpenAI API]
    B --> E[Supabase SDK]
    E --> F[Supabase Service]
    
    subgraph "Frontend Layer"
        B
        C
    end
    
    subgraph "External Services"
        D
        F
    end
```

## 2. Technology Description

- **Frontend**: React@18 + TypeScript@5 + Vite@5 + TailwindCSS@3
- **Audio Processing**: Web Audio API + Tone.js@14
- **AI Integration**: OpenAI API (GPT-4 + Whisper)
- **Backend**: Supabase (Authentication + Database + Storage)
- **State Management**: Zustand@4
- **UI Components**: Custom pixel art components + Framer Motion@10

## 3. Route Definitions

| Route | Purpose |
|-------|---------|
| / | Home page with app introduction and quick demo |
| /create | Main beat creator interface with AI input and sequencer |
| /library | User's saved beats and preset collection |
| /settings | Audio preferences and API configuration |
| /login | User authentication page |
| /register | User registration page |
| /beat/:id | Individual beat view and sharing page |

## 4. API Definitions

### 4.1 Core API

**OpenAI Integration**
```
POST https://api.openai.com/v1/chat/completions
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| model | string | true | GPT-4 model for beat pattern generation |
| messages | array | true | User input for beat description |
| temperature | number | false | Creativity level for beat generation |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| choices | array | Generated beat pattern configuration |

**Voice Processing**
```
POST https://api.openai.com/v1/audio/transcriptions
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| file | blob | true | Audio file from user's microphone |
| model | string | true | Whisper model for speech recognition |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| text | string | Transcribed text from audio input |

### 4.2 Supabase API

**Beat Storage**
```
POST /rest/v1/beats
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| title | string | true | Beat title |
| pattern | json | true | Beat pattern data |
| tempo | number | true | BPM value |
| user_id | uuid | true | Owner user ID |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| id | uuid | Unique beat identifier |
| created_at | timestamp | Creation timestamp |

## 5. Data Model

### 5.1 Data Model Definition

```mermaid
erDiagram
    USERS ||--o{ BEATS : creates
    USERS ||--o{ USER_SETTINGS : has
    BEATS ||--o{ BEAT_SHARES : shared_as
    
    USERS {
        uuid id PK
        string email
        string name
        timestamp created_at
        timestamp updated_at
    }
    
    BEATS {
        uuid id PK
        uuid user_id FK
        string title
        json pattern
        int tempo
        string genre
        boolean is_public
        timestamp created_at
        timestamp updated_at
    }
    
    USER_SETTINGS {
        uuid id PK
        uuid user_id FK
        json audio_preferences
        string openai_api_key
        json export_settings
        timestamp updated_at
    }
    
    BEAT_SHARES {
        uuid id PK
        uuid beat_id FK
        string share_token
        int view_count
        timestamp created_at
        timestamp expires_at
    }
```

### 5.2 Data Definition Language

**Users Table**
```sql
-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

-- Grant permissions
GRANT SELECT, UPDATE ON users TO authenticated;
GRANT SELECT ON users TO anon;
```

**Beats Table**
```sql
-- Create beats table
CREATE TABLE beats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    pattern JSONB NOT NULL,
    tempo INTEGER NOT NULL CHECK (tempo >= 60 AND tempo <= 200),
    genre VARCHAR(50),
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_beats_user_id ON beats(user_id);
CREATE INDEX idx_beats_created_at ON beats(created_at DESC);
CREATE INDEX idx_beats_public ON beats(is_public) WHERE is_public = true;

-- Enable RLS
ALTER TABLE beats ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own beats" ON beats
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view public beats" ON beats
    FOR SELECT USING (is_public = true);

CREATE POLICY "Users can insert own beats" ON beats
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own beats" ON beats
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own beats" ON beats
    FOR DELETE USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL PRIVILEGES ON beats TO authenticated;
GRANT SELECT ON beats TO anon;
```

**User Settings Table**
```sql
-- Create user_settings table
CREATE TABLE user_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    audio_preferences JSONB DEFAULT '{}',
    openai_api_key TEXT,
    export_settings JSONB DEFAULT '{"format": "wav", "quality": "high"}',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can manage own settings" ON user_settings
    FOR ALL USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL PRIVILEGES ON user_settings TO authenticated;
```

**Beat Shares Table**
```sql
-- Create beat_shares table
CREATE TABLE beat_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    beat_id UUID REFERENCES beats(id) ON DELETE CASCADE,
    share_token VARCHAR(32) UNIQUE NOT NULL,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days')
);

-- Create indexes
CREATE INDEX idx_beat_shares_token ON beat_shares(share_token);
CREATE INDEX idx_beat_shares_beat_id ON beat_shares(beat_id);

-- Enable RLS
ALTER TABLE beat_shares ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view active shares" ON beat_shares
    FOR SELECT USING (expires_at > NOW());

-- Grant permissions
GRANT SELECT ON beat_shares TO anon;
GRANT ALL PRIVILEGES ON beat_shares TO authenticated;

-- Initial data
INSERT INTO beats (user_id, title, pattern, tempo, genre, is_public) VALUES
(gen_random_uuid(), 'Classic Rock Beat', '{"kick":[0,8],"snare":[4,12],"hihat":[0,2,4,6,8,10,12,14]}', 120, 'rock', true),
(gen_random_uuid(), 'Hip Hop Groove', '{"kick":[0,6,10],"snare":[4,12],"hihat":[2,6,10,14]}', 95, 'hip-hop', true),
(gen_random_uuid(), 'Electronic Dance', '{"kick":[0,4,8,12],"snare":[4,12],"hihat":[2,6,10,14]}', 128, 'electronic', true);
```