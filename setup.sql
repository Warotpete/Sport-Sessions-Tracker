-- ============================================================
-- DROP TABLES (in reverse dependency order)
-- ============================================================
DROP TABLE ValidFor;
DROP TABLE Includes;
DROP TABLE Forms;
DROP TABLE OccurAt;
DROP TABLE Involve;
DROP TABLE Plays;
DROP TABLE Participate;
DROP TABLE Performance;
DROP TABLE DailyConditions;
DROP TABLE Teams;
DROP TABLE Location;
DROP TABLE LocationType;
DROP TABLE Position;
DROP TABLE PositionAbbreviation;
DROP TABLE Sport;
DROP TABLE SportCategory;
DROP TABLE GameSession;
DROP TABLE CasualSession;
DROP TABLE TrainingSession;
DROP TABLE Athlete;

-- ============================================================
-- CREATE TABLES
-- ============================================================

CREATE TABLE Athlete (
    id INTEGER,
    name VARCHAR(100),
    age INTEGER,
    height DECIMAL(5,2),
    weight DECIMAL(5,2),
    PRIMARY KEY (id)
);

CREATE TABLE TrainingSession (
    session_id INTEGER,
    session_date DATE,
    session_time VARCHAR(10),
    duration INTEGER,
    intensity VARCHAR(50),
    PRIMARY KEY (session_id)
);

CREATE TABLE CasualSession (
    session_id INTEGER,
    spontaneity_level VARCHAR(50),
    social_focus VARCHAR(100),
    fun_priority VARCHAR(50),
    PRIMARY KEY (session_id),
    FOREIGN KEY (session_id) REFERENCES TrainingSession(session_id) ON DELETE CASCADE
);

CREATE TABLE GameSession (
    session_id INTEGER,
    competitive_level VARCHAR(50),
    rule_strictness VARCHAR(50),
    score VARCHAR(50),
    PRIMARY KEY (session_id),
    FOREIGN KEY (session_id) REFERENCES TrainingSession(session_id) ON DELETE CASCADE
);

CREATE TABLE SportCategory (
    category VARCHAR(50),
    environment VARCHAR(50),
    PRIMARY KEY (category)
);

CREATE TABLE Sport (
    name VARCHAR(100),
    team_size INTEGER,
    category VARCHAR(50),
    PRIMARY KEY (name),
    FOREIGN KEY (category) REFERENCES SportCategory(category)
);

CREATE TABLE PositionAbbreviation (
    position_name VARCHAR(100),
    abbreviation VARCHAR(5),
    PRIMARY KEY (position_name)
);

CREATE TABLE Position (
    position_id INTEGER,
    position_name VARCHAR(100),
    tactical_focus VARCHAR(100),
    PRIMARY KEY (position_id),
    FOREIGN KEY (position_name) REFERENCES PositionAbbreviation(position_name)
);

CREATE TABLE LocationType (
    location_name VARCHAR(100),
    indoor_outdoor VARCHAR(10),
    PRIMARY KEY (location_name)
);

CREATE TABLE Location (
    location_id INTEGER,
    location_name VARCHAR(100),
    surface VARCHAR(50),
    PRIMARY KEY (location_id),
    FOREIGN KEY (location_name) REFERENCES LocationType(location_name)
);

CREATE TABLE Teams (
    team_id INTEGER,
    team_name VARCHAR(100),
    team_size INTEGER,
    formation VARCHAR(50),
    PRIMARY KEY (team_id)
);

CREATE TABLE DailyConditions (
    condition_id INTEGER,
    athlete_id INTEGER,
    sleep_quality VARCHAR(50),
    health VARCHAR(50),
    injury VARCHAR(100),
    PRIMARY KEY (condition_id),
    FOREIGN KEY (athlete_id) REFERENCES Athlete(id) ON DELETE CASCADE
);

CREATE TABLE Performance (
    athlete_id     NUMBER,
    session_id     NUMBER,
    stat_name      VARCHAR2(50),
    points_goals   NUMBER,
    self_rating    NUMBER,
    PRIMARY KEY (athlete_id, session_id),
    FOREIGN KEY (athlete_id) REFERENCES Athlete(id),
    FOREIGN KEY (session_id) REFERENCES TrainingSession(session_id)
);

CREATE TABLE Participate (
    athlete_id INTEGER,
    session_id INTEGER,
    PRIMARY KEY (athlete_id, session_id),
    FOREIGN KEY (athlete_id) REFERENCES Athlete(id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES TrainingSession(session_id) ON DELETE CASCADE
);

CREATE TABLE Plays (
    athlete_id INTEGER,
    position_id INTEGER,
    PRIMARY KEY (athlete_id, position_id),
    FOREIGN KEY (athlete_id) REFERENCES Athlete(id) ON DELETE CASCADE,
    FOREIGN KEY (position_id) REFERENCES Position(position_id) ON DELETE CASCADE
);

CREATE TABLE Involve (
    session_id INTEGER,
    sport_name VARCHAR(100),
    PRIMARY KEY (session_id, sport_name),
    FOREIGN KEY (session_id) REFERENCES TrainingSession(session_id) ON DELETE CASCADE,
    FOREIGN KEY (sport_name) REFERENCES Sport(name) ON DELETE CASCADE
);

CREATE TABLE OccurAt (
    session_id INTEGER,
    location_id INTEGER,
    PRIMARY KEY (session_id, location_id),
    FOREIGN KEY (session_id) REFERENCES TrainingSession(session_id) ON DELETE CASCADE,
    FOREIGN KEY (location_id) REFERENCES Location(location_id) ON DELETE CASCADE
);

CREATE TABLE Forms (
    session_id INTEGER,
    team_id INTEGER,
    PRIMARY KEY (session_id, team_id),
    FOREIGN KEY (session_id) REFERENCES TrainingSession(session_id) ON DELETE CASCADE,
    FOREIGN KEY (team_id) REFERENCES Teams(team_id) ON DELETE CASCADE
);

CREATE TABLE Includes (
    athlete_id INTEGER,
    team_id INTEGER,
    PRIMARY KEY (athlete_id, team_id),
    FOREIGN KEY (athlete_id) REFERENCES Athlete(id) ON DELETE CASCADE,
    FOREIGN KEY (team_id) REFERENCES Teams(team_id) ON DELETE CASCADE
);

CREATE TABLE ValidFor (
    position_id INTEGER,
    sport_name VARCHAR(100),
    PRIMARY KEY (position_id, sport_name),
    FOREIGN KEY (position_id) REFERENCES Position(position_id) ON DELETE CASCADE,
    FOREIGN KEY (sport_name) REFERENCES Sport(name) ON DELETE CASCADE
);

-- ============================================================
-- INSERT STATEMENTS
-- ============================================================

-- Athlete
INSERT INTO Athlete VALUES (1, 'Alice Chen', 22, 1.68, 62.5);
INSERT INTO Athlete VALUES (2, 'Bob Martinez', 25, 1.82, 78.0);
INSERT INTO Athlete VALUES (3, 'Clara Kim', 20, 1.65, 58.0);
INSERT INTO Athlete VALUES (4, 'David Nguyen', 28, 1.75, 74.5);
INSERT INTO Athlete VALUES (5, 'Emma Patel', 23, 1.70, 63.0);
INSERT INTO Athlete VALUES (6, 'Frank Osei', 26, 1.88, 85.0);
INSERT INTO Athlete VALUES (7, 'Grace Liu', 21, 1.60, 55.5);

-- TrainingSession
INSERT INTO TrainingSession VALUES (1, DATE '2024-01-10', '09:00', 90, 'High');
INSERT INTO TrainingSession VALUES (2, DATE '2024-01-12', '14:00', 60, 'Medium');
INSERT INTO TrainingSession VALUES (3, DATE '2024-01-15', '10:00', 75, 'Low');
INSERT INTO TrainingSession VALUES (4, DATE '2024-01-18', '16:00', 120, 'High');
INSERT INTO TrainingSession VALUES (5, DATE '2024-01-20', '11:00', 45, 'Medium');
INSERT INTO TrainingSession VALUES (6, DATE '2024-01-22', '08:00', 90, 'High');
INSERT INTO TrainingSession VALUES (7, DATE '2024-01-25', '13:00', 60, 'Low');
INSERT INTO TrainingSession VALUES (8, DATE '2024-01-30', '10:00', 60, 'High');
INSERT INTO TrainingSession VALUES (9, DATE '2024-02-01', '09:00', 60, 'Medium');

-- CasualSession
INSERT INTO CasualSession VALUES (2, 'High', 'Friend group hangout', 'High');
INSERT INTO CasualSession VALUES (3, 'Medium', 'Open gym with strangers', 'Medium');
INSERT INTO CasualSession VALUES (5, 'Low', 'Solo practice', 'Low');
INSERT INTO CasualSession VALUES (7, 'High', 'Neighbourhood pickup game', 'High');

-- GameSession
INSERT INTO GameSession VALUES (1, 'High', 'Strict', '3-2');
INSERT INTO GameSession VALUES (4, 'High', 'Strict', '5-1');
INSERT INTO GameSession VALUES (6, 'Medium', 'Relaxed', '2-2');

-- SportCategory
INSERT INTO SportCategory VALUES ('Team Sport', 'Outdoor');
INSERT INTO SportCategory VALUES ('Racket Sport', 'Indoor');
INSERT INTO SportCategory VALUES ('Combat Sport', 'Indoor');
INSERT INTO SportCategory VALUES ('Aquatic Sport', 'Indoor');
INSERT INTO SportCategory VALUES ('Individual Sport', 'Outdoor');

-- Sport
INSERT INTO Sport VALUES ('Soccer', 11, 'Team Sport');
INSERT INTO Sport VALUES ('Basketball', 5, 'Team Sport');
INSERT INTO Sport VALUES ('Badminton', 2, 'Racket Sport');
INSERT INTO Sport VALUES ('Boxing', 1, 'Combat Sport');
INSERT INTO Sport VALUES ('Swimming', 1, 'Aquatic Sport');
INSERT INTO Sport VALUES ('Tennis', 2, 'Racket Sport');
INSERT INTO Sport VALUES ('Volleyball', 6, 'Team Sport');

-- PositionAbbreviation
INSERT INTO PositionAbbreviation VALUES ('Goalkeeper', 'GK');
INSERT INTO PositionAbbreviation VALUES ('Defender', 'DEF');
INSERT INTO PositionAbbreviation VALUES ('Midfielder', 'MID');
INSERT INTO PositionAbbreviation VALUES ('Forward', 'FWD');
INSERT INTO PositionAbbreviation VALUES ('Point Guard', 'PG');
INSERT INTO PositionAbbreviation VALUES ('Center', 'C');
INSERT INTO PositionAbbreviation VALUES ('Setter', 'SET');

-- Position
INSERT INTO Position VALUES (1, 'Goalkeeper', 'Shot stopping and distribution');
INSERT INTO Position VALUES (2, 'Defender', 'Defensive pressure and marking');
INSERT INTO Position VALUES (3, 'Midfielder', 'Ball control and transition play');
INSERT INTO Position VALUES (4, 'Forward', 'Finishing and pressing');
INSERT INTO Position VALUES (5, 'Point Guard', 'Playmaking and ball handling');
INSERT INTO Position VALUES (6, 'Center', 'Post play and rebounding');
INSERT INTO Position VALUES (7, 'Setter', 'Distributing and positioning');

-- LocationType
INSERT INTO LocationType VALUES ('Downtown Arena', 'Indoor');
INSERT INTO LocationType VALUES ('City Park Field', 'Outdoor');
INSERT INTO LocationType VALUES ('University Gym', 'Indoor');
INSERT INTO LocationType VALUES ('Beach Court', 'Outdoor');
INSERT INTO LocationType VALUES ('Community Centre', 'Indoor');

-- Location
INSERT INTO Location VALUES (1, 'Downtown Arena', 'Hardwood');
INSERT INTO Location VALUES (2, 'City Park Field', 'Grass');
INSERT INTO Location VALUES (3, 'University Gym', 'Hardwood');
INSERT INTO Location VALUES (4, 'Beach Court', 'Sand');
INSERT INTO Location VALUES (5, 'Community Centre', 'Rubber');

-- Teams
INSERT INTO Teams VALUES (1, 'Team Alpha', 11, '4-3-3');
INSERT INTO Teams VALUES (2, 'Team Beta', 11, '4-4-2');
INSERT INTO Teams VALUES (3, 'Team Gamma', 5, '3-5-2');
INSERT INTO Teams VALUES (4, 'Team Delta', 6, '5-3-2');
INSERT INTO Teams VALUES (5, 'Team Epsilon', 11, '4-2-3-1');

-- DailyConditions
INSERT INTO DailyConditions VALUES (1, 1, 'Good', 'Healthy', 'None');
INSERT INTO DailyConditions VALUES (2, 2, 'Poor', 'Fatigued', 'Minor knee strain');
INSERT INTO DailyConditions VALUES (3, 3, 'Excellent', 'Healthy', 'None');
INSERT INTO DailyConditions VALUES (4, 4, 'Good', 'Healthy', 'None');
INSERT INTO DailyConditions VALUES (5, 5, 'Fair', 'Mild cold', 'None');
INSERT INTO DailyConditions VALUES (6, 6, 'Good', 'Healthy', 'Ankle soreness');
INSERT INTO DailyConditions VALUES (7, 7, 'Excellent', 'Healthy', 'None');

-- Performance

INSERT INTO Performance VALUES (1, 1, 'Soccer Stats', 2, 8);
INSERT INTO Performance VALUES (2, 1, 'Soccer Stats', 1, 7);
INSERT INTO Performance VALUES (3, 2, 'Basketball Stats', 15, 7);
INSERT INTO Performance VALUES (4, 2, 'Basketball Stats', 10, 6);
INSERT INTO Performance VALUES (5, 3, 'Badminton Stats', 21, 9);
INSERT INTO Performance VALUES (6, 4, 'Soccer Stats', 3, 9);
INSERT INTO Performance VALUES (1, 4, 'Soccer Stats', 2, 8);
INSERT INTO Performance VALUES (7, 5, 'Volleyball Stats', 10, 6);
INSERT INTO Performance VALUES (2, 5, 'Volleyball Stats', 8, 7);
INSERT INTO Performance VALUES (1, 6, 'Soccer Stats', 1, 7);
INSERT INTO Performance VALUES (1, 7, 'Tennis Stats', 6, 8);

-- Participate
INSERT INTO Participate VALUES (1, 1);
INSERT INTO Participate VALUES (2, 1);
INSERT INTO Participate VALUES (3, 2);
INSERT INTO Participate VALUES (4, 2);
INSERT INTO Participate VALUES (5, 3);
INSERT INTO Participate VALUES (6, 4);
INSERT INTO Participate VALUES (7, 5);
INSERT INTO Participate VALUES (1, 4);
INSERT INTO Participate VALUES (2, 5);
-- make athlete 1 play all sports
INSERT INTO Participate VALUES (1, 2);
INSERT INTO Participate VALUES (1, 3);
INSERT INTO Participate VALUES (1, 5);
INSERT INTO Participate VALUES (1, 6);
INSERT INTO Participate VALUES (1, 7);
INSERT INTO Participate VALUES (1, 8);
INSERT INTO Participate VALUES (1, 9);

-- Plays
INSERT INTO Plays VALUES (1, 1);
INSERT INTO Plays VALUES (2, 2);
INSERT INTO Plays VALUES (3, 3);
INSERT INTO Plays VALUES (4, 4);
INSERT INTO Plays VALUES (5, 5);
INSERT INTO Plays VALUES (6, 6);
INSERT INTO Plays VALUES (7, 7);

-- Involve
INSERT INTO Involve VALUES (1, 'Soccer');
INSERT INTO Involve VALUES (2, 'Basketball');
INSERT INTO Involve VALUES (3, 'Badminton');
INSERT INTO Involve VALUES (4, 'Soccer');
INSERT INTO Involve VALUES (5, 'Volleyball');
INSERT INTO Involve VALUES (6, 'Soccer');
INSERT INTO Involve VALUES (7, 'Tennis');
INSERT INTO Involve VALUES (8, 'Boxing');
INSERT INTO Involve VALUES (9, 'Swimming');
-- OccurAt
INSERT INTO OccurAt VALUES (1, 2);
INSERT INTO OccurAt VALUES (2, 1);
INSERT INTO OccurAt VALUES (3, 3);
INSERT INTO OccurAt VALUES (4, 2);
INSERT INTO OccurAt VALUES (5, 4);
INSERT INTO OccurAt VALUES (6, 2);
INSERT INTO OccurAt VALUES (7, 5);

-- Forms
INSERT INTO Forms VALUES (1, 1);
INSERT INTO Forms VALUES (1, 2);
INSERT INTO Forms VALUES (4, 1);
INSERT INTO Forms VALUES (4, 2);
INSERT INTO Forms VALUES (6, 3);
INSERT INTO Forms VALUES (2, 4);
INSERT INTO Forms VALUES (5, 5);

-- Includes
INSERT INTO Includes VALUES (1, 1);
INSERT INTO Includes VALUES (2, 1);
INSERT INTO Includes VALUES (3, 2);
INSERT INTO Includes VALUES (4, 2);
INSERT INTO Includes VALUES (5, 3);
INSERT INTO Includes VALUES (6, 4);
INSERT INTO Includes VALUES (7, 5);

-- ValidFor
INSERT INTO ValidFor VALUES (1, 'Soccer');
INSERT INTO ValidFor VALUES (2, 'Soccer');
INSERT INTO ValidFor VALUES (3, 'Soccer');
INSERT INTO ValidFor VALUES (4, 'Soccer');
INSERT INTO ValidFor VALUES (5, 'Basketball');
INSERT INTO ValidFor VALUES (6, 'Basketball');
INSERT INTO ValidFor VALUES (7, 'Volleyball');
