-- =============================================
-- 101 OKEY ASISTANI - SUPABASE DATABASE SCHEMA
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- ENUM TYPES
-- =============================================

-- Game status enum
CREATE TYPE game_status AS ENUM ('active', 'finished');

-- Win type enum
CREATE TYPE win_type AS ENUM ('normal', 'okey', 'elden', 'elden_okey');

-- =============================================
-- TABLES
-- =============================================

-- Games table
CREATE TABLE games (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    access_code VARCHAR(6) UNIQUE NOT NULL,
    status game_status DEFAULT 'active' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    config JSONB DEFAULT '{
        "target_score": 11,
        "penalty_default": 202,
        "penalty_extra": 101,
        "drop_normal": -101,
        "drop_okey": -202,
        "drop_elden": -202,
        "drop_elden_okey": -404,
        "is_team_mode": false
    }'::jsonb NOT NULL
);

-- Players table
CREATE TABLE players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    total_score INTEGER DEFAULT 0 NOT NULL,
    position INTEGER NOT NULL CHECK (position >= 0 AND position <= 3),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Ensure unique position per game
    UNIQUE(game_id, position)
);

-- Rounds table
CREATE TABLE rounds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL,
    winner_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    win_type win_type NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Ensure unique round number per game
    UNIQUE(game_id, round_number)
);

-- Scores table
CREATE TABLE scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    value INTEGER NOT NULL,
    is_penalty BOOLEAN DEFAULT FALSE NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Ensure one score per player per round
    UNIQUE(round_id, player_id)
);

-- =============================================
-- INDEXES
-- =============================================

-- Index for finding games by access code
CREATE INDEX idx_games_access_code ON games(access_code);

-- Index for finding players by game
CREATE INDEX idx_players_game_id ON players(game_id);

-- Index for finding rounds by game
CREATE INDEX idx_rounds_game_id ON rounds(game_id);

-- Index for finding scores by round
CREATE INDEX idx_scores_round_id ON scores(round_id);

-- Index for finding scores by player
CREATE INDEX idx_scores_player_id ON scores(player_id);

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to generate random access code
CREATE OR REPLACE FUNCTION generate_access_code()
RETURNS VARCHAR(6) AS $$
DECLARE
    chars VARCHAR(36) := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    result VARCHAR(6) := '';
    i INTEGER;
BEGIN
    FOR i IN 1..6 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to update player total scores after a round
CREATE OR REPLACE FUNCTION update_player_scores()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the player's total score
    UPDATE players
    SET total_score = (
        SELECT COALESCE(SUM(s.value), 0)
        FROM scores s
        JOIN rounds r ON s.round_id = r.id
        WHERE s.player_id = NEW.player_id
    )
    WHERE id = NEW.player_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update scores on insert/update/delete
CREATE TRIGGER trigger_update_player_scores
AFTER INSERT OR UPDATE OR DELETE ON scores
FOR EACH ROW
EXECUTE FUNCTION update_player_scores();

-- Function to get next round number
CREATE OR REPLACE FUNCTION get_next_round_number(p_game_id UUID)
RETURNS INTEGER AS $$
DECLARE
    next_num INTEGER;
BEGIN
    SELECT COALESCE(MAX(round_number), 0) + 1
    INTO next_num
    FROM rounds
    WHERE game_id = p_game_id;
    
    RETURN next_num;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

-- Enable RLS on all tables
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read games
CREATE POLICY "Games are viewable by everyone"
ON games FOR SELECT
USING (true);

-- Policy: Anyone can create games
CREATE POLICY "Anyone can create games"
ON games FOR INSERT
WITH CHECK (true);

-- Policy: Anyone can update active games
CREATE POLICY "Anyone can update active games"
ON games FOR UPDATE
USING (status = 'active')
WITH CHECK (status IN ('active', 'finished'));

-- Policy: Players are viewable by everyone
CREATE POLICY "Players are viewable by everyone"
ON players FOR SELECT
USING (true);

-- Policy: Anyone can create players
CREATE POLICY "Anyone can create players"
ON players FOR INSERT
WITH CHECK (true);

-- Policy: Anyone can update players in active games
CREATE POLICY "Anyone can update players"
ON players FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM games
        WHERE games.id = players.game_id
        AND games.status = 'active'
    )
);

-- Policy: Rounds are viewable by everyone
CREATE POLICY "Rounds are viewable by everyone"
ON rounds FOR SELECT
USING (true);

-- Policy: Anyone can create rounds in active games
CREATE POLICY "Anyone can create rounds"
ON rounds FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM games
        WHERE games.id = game_id
        AND games.status = 'active'
    )
);

-- Policy: Scores are viewable by everyone
CREATE POLICY "Scores are viewable by everyone"
ON scores FOR SELECT
USING (true);

-- Policy: Anyone can create scores
CREATE POLICY "Anyone can create scores"
ON scores FOR INSERT
WITH CHECK (true);

-- Policy: Anyone can delete scores (for undo functionality)
CREATE POLICY "Anyone can delete scores"
ON scores FOR DELETE
USING (true);

-- =============================================
-- REALTIME SUBSCRIPTIONS
-- =============================================

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE games;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE rounds;
ALTER PUBLICATION supabase_realtime ADD TABLE scores;

-- =============================================
-- SAMPLE DATA (for testing - optional)
-- =============================================

-- Uncomment below to insert test data
/*
INSERT INTO games (id, access_code, status, config)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'TEST01',
    'active',
    '{"target_score": 11, "penalty_default": 202, "penalty_extra": 101, "drop_normal": -101, "drop_okey": -202, "drop_elden": -202, "drop_elden_okey": -404, "is_team_mode": false}'
);

INSERT INTO players (game_id, name, position) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Ahmet', 0),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Mehmet', 1),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Ayşe', 2),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Fatma', 3);
*/

