const oracledb = require('oracledb');
const loadEnvFile = require('./utils/envUtil');

const envVariables = loadEnvFile('./.env');

const dbConfig = {
    user: envVariables.ORACLE_USER,
    password: envVariables.ORACLE_PASS,
    connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
    poolMin: 1,
    poolMax: 3,
    poolIncrement: 1,
    poolTimeout: 60
};

async function initializeConnectionPool() {
    try {
        await oracledb.createPool(dbConfig);
        console.log('Connection pool started');
    } catch (err) {
        console.error('Initialization error: ' + err.message);
    }
}

async function closePoolAndExit() {
    console.log('\nTerminating');
    try {
        await oracledb.getPool().close(10);
        console.log('Pool closed');
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}

initializeConnectionPool();

process
    .once('SIGTERM', closePoolAndExit)
    .once('SIGINT', closePoolAndExit);


// ----------------------------------------------------------
// Wrapper to manage OracleDB actions
async function withOracleDB(action) {
    let connection;
    try {
        connection = await oracledb.getConnection();
        return await action(connection);
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
}


// ----------------------------------------------------------
// EXISTING FUNCTIONS (unchanged from original)

async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => false);
}

async function fetchAllAthletes() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT id, name, age, 
                    ROUND(height, 2) AS height, 
                    ROUND(weight, 2) AS weight 
            FROM Athlete ORDER BY id`
        );
        return result.rows;
    }).catch(() => []);
}

// Insert a new athlete into Athlete table
async function insertAthlete(id, name, age, height, weight) {
    return await withOracleDB(async (connection) => {
        try {
            const result = await connection.execute(
                `INSERT INTO Athlete (id, name, age, height, weight) VALUES (:id, :name, :age, :height, :weight)`,
                [id, name, age, height, weight],
                { autoCommit: true }
            );
            return result.rowsAffected && result.rowsAffected > 0;
        } catch (err) {
            return err.message;
        }
    }).catch((err) => err.message || false);
}

// Delete an athlete by ID
async function deleteAthlete(id) {
    return await withOracleDB(async (conn) => {
        try {
            // find sessions athlete participates in
            const sessions = await conn.execute(
                `SELECT session_id FROM Participate WHERE athlete_id = :id`,
                { id }
            );

            for (const row of sessions.rows) {
                const session_id = row[0];

                // count athletes in that session
                const countRes = await conn.execute(
                    `SELECT COUNT(*) FROM Participate WHERE session_id = :sid`,
                    { sid: session_id }
                );

                const count = countRes.rows[0][0];

                // if only 1 athlete → delete session
                if (count === 1) {
                    await deleteSessionInternal(conn, session_id);
                }
            }

            // delete athlete-related data
            await conn.execute(`DELETE FROM Participate WHERE athlete_id = :id`, { id });
            await conn.execute(`DELETE FROM Performance WHERE athlete_id = :id`, { id });
            await conn.execute(`DELETE FROM Plays WHERE athlete_id = :id`, { id });
            await conn.execute(`DELETE FROM Includes WHERE athlete_id = :id`, { id });

            // delete athlete
            const result = await conn.execute(
                `DELETE FROM Athlete WHERE id = :id`,
                { id },
                { autoCommit: true }
            );

            await conn.commit();

            return { success: result.rowsAffected > 0 };

        } catch (err) {
            console.error(err);
            return { success: false, message: err.message };
        }
    });
}

async function deleteSessionInternal(conn, session_id) {
    await conn.execute(`DELETE FROM Participate WHERE session_id = :id`, { id: session_id });
    await conn.execute(`DELETE FROM Performance WHERE session_id = :id`, { id: session_id });
    await conn.execute(`DELETE FROM Involve WHERE session_id = :id`, { id: session_id });
    await conn.execute(`DELETE FROM GameSession WHERE session_id = :id`, { id: session_id });
    await conn.execute(`DELETE FROM CasualSession WHERE session_id = :id`, { id: session_id });
    await conn.execute(`DELETE FROM OccurAt WHERE session_id = :id`, { id: session_id });
    await conn.execute(`DELETE FROM Forms WHERE session_id = :id`, { id: session_id });

    await conn.execute(
        `DELETE FROM TrainingSession WHERE session_id = :id`,
        { id: session_id }
    );
}

async function insertSession(session_id, session_date, session_time, duration, intensity, sport, type, athletes) {
    return await withOracleDB(async (connection) => {
        const pkCheck = await connection.execute(
            `SELECT session_id FROM TrainingSession WHERE session_id = :session_id`,
            [session_id]
        );
        if (pkCheck.rows.length > 0) {
            return { success: false, message: `Session ID ${session_id} already exists.` };
        }

        // Check sport exists
        const sportCheck = await connection.execute(
            `SELECT name FROM Sport WHERE LOWER(name) = LOWER(:sport)`, [sport]
        );
        if (sportCheck.rows.length === 0) {
            return { success: false, message: `Sport "${sport}" does not exist.` };
        }
        const exactSport = sportCheck.rows[0][0];

        try {
            await connection.execute(
                `INSERT INTO TrainingSession (session_id, session_date, session_time, duration, intensity)
                 VALUES (:session_id, TO_DATE(:session_date, 'YYYY-MM-DD'), :session_time, :duration, :intensity)`,
                { session_id, session_date, session_time, duration, intensity },
                { autoCommit: false }
            );

            // Insert into Involve
            await connection.execute(
                `INSERT INTO Involve (session_id, sport_name) VALUES (:sid, :sport)`,
                { sid: session_id, sport: exactSport },
                { autoCommit: false }
            );

            // Insert into subtype table
            if (type.toLowerCase() === 'game') {
                await connection.execute(
                    `INSERT INTO GameSession (session_id, competitive_level, rule_strictness, score)
                     VALUES (:sid, 'High', 'Strict', '0-0')`,
                    { sid: session_id }, { autoCommit: false }
                );
            } else if (type.toLowerCase() === 'casual') {
                await connection.execute(
                    `INSERT INTO CasualSession (session_id, spontaneity_level, social_focus, fun_priority)
                     VALUES (:sid, 'Medium', 'General', 'High')`,
                    { sid: session_id }, { autoCommit: false }
                );
            }

            if (athletes && athletes.length > 0) {
                for (const aid of athletes) {
                    await connection.execute(
                        `INSERT INTO PARTICIPATE (athlete_id, session_id)
                        VALUES (:aid, :sid)`,
                        { aid, sid: session_id },
                        { autoCommit: false }
                    );
                }
            }

            await connection.commit();
            return { success: true };
        } catch (err) {
            await connection.rollback();
            return { success: false, message: err.message };
        }
    }).catch((err) => ({ success: false, message: err.message || 'Insert failed.' }));
}

async function insertTeam(team_id, team_name, team_size, formation) {
    return await withOracleDB(async (connection) => {
        await connection.execute(
            `INSERT INTO Teams (team_id, team_name, team_size, formation)
             VALUES (:team_id, :team_name, :team_size, :formation)`,
            [team_id, team_name, team_size, formation],
            { autoCommit: true }
        );

        return { success: true, message: 'Team added successfully!' };
    }).catch(err => ({
        success: false,
        message: 'Insert failed: ' + err.message
    }));
}

async function insertParticipation(athlete_id, session_id) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO Participate (athlete_id, session_id) 
             VALUES (:athlete_id, :session_id)`,
            [athlete_id, session_id],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function fetchAllSessions() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM TrainingSession');
        return result.rows;
    }).catch(() => []);
}

async function fetchSessionsNotJoined(athlete_id) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT session_id, TO_CHAR(session_date, 'YYYY-MM-DD'), intensity
             FROM TrainingSession
             WHERE session_id NOT IN (
                 SELECT session_id FROM Participate WHERE athlete_id = :athlete_id
             )
             ORDER BY session_id`,
            [athlete_id]
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchAthleteCurrentSessions(athlete_id) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT ts.session_id, TO_CHAR(ts.session_date, 'YYYY-MM-DD'), ts.intensity
             FROM TrainingSession ts
             JOIN Participate p ON ts.session_id = p.session_id
             WHERE p.athlete_id = :athlete_id
             ORDER BY ts.session_date DESC`,
            [athlete_id]
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchSessionParticipation() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT ts.session_id,
                   TO_CHAR(ts.session_date, 'YYYY-MM-DD') AS session_date,
                   ts.session_time,
                   ts.duration,
                   ts.intensity,
                   NVL(a.athletes, '—') AS athletes,
                   NVL(inv.sport_name, '—') AS sport_name,
                   CASE
                       WHEN EXISTS (SELECT 1 FROM GameSession gs WHERE gs.session_id = ts.session_id) THEN 'Game'
                       WHEN EXISTS (SELECT 1 FROM CasualSession cs WHERE cs.session_id = ts.session_id) THEN 'Casual'
                       ELSE 'Training'
                   END AS session_type
            FROM TrainingSession ts
            LEFT JOIN (
                SELECT p.session_id,
                       LISTAGG(a2.name, ', ') WITHIN GROUP (ORDER BY a2.name) AS athletes
                FROM Participate p
                JOIN Athlete a2 ON p.athlete_id = a2.id
                GROUP BY p.session_id
            ) a ON ts.session_id = a.session_id
            LEFT JOIN Involve inv ON ts.session_id = inv.session_id
            ORDER BY ts.session_id
        `);
        return result.rows;
    }).catch(() => []);
}

async function fetchAthletesForUpdate() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT id, name, age, 
                    ROUND(height, 2) AS height, 
                    ROUND(weight, 2) AS weight 
            FROM Athlete ORDER BY id`
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchPositionsBySport(sport) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT p.position_id, p.position_name
            FROM Position p
            JOIN ValidFor v ON p.position_id = v.position_id
            WHERE v.sport_name = :sport
            ORDER BY p.position_name
        `, [sport]);

        return result.rows;
    }).catch(() => []);
}

async function insertPosition(athlete_id, position_id) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO Plays (athlete_id, position_id)
             VALUES (:athlete_id, :position_id)`,
            [athlete_id, position_id],
            { autoCommit: true }
        );
        return result.rowsAffected > 0;
    }).catch(() => false);
}

async function fetchPositionsForAthlete(athlete_id) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT p.position_name, v.sport_name
            FROM Plays pl
            JOIN Position p ON pl.position_id = p.position_id
            JOIN ValidFor v ON p.position_id = v.position_id
            WHERE pl.athlete_id = :athlete_id
        `, [athlete_id]);
        return result.rows;
    }).catch(() => []);
}

async function updateAthlete(id, age, height, weight) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE Athlete SET age = :age, height = :height, weight = :weight WHERE id = :id`,
            [age, height, weight, id],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function fetchAllDailyConditions() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT dc.condition_id, a.name, dc.sleep_quality, 
                   dc.health, dc.injury, dc.athlete_id
            FROM DailyConditions dc
            JOIN Athlete a ON dc.athlete_id = a.id
            ORDER BY dc.condition_id
        `);
        return result.rows;
    }).catch(() => []);
}

async function deleteDailyCondition(condition_id) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM DailyConditions WHERE condition_id = :condition_id`,
            [condition_id],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}


// ----------------------------------------------------------
// INSERT: DailyConditions (FK to Athlete — ON DELETE CASCADE already in schema)
// Validates FK existence before inserting and gives a clear error if athlete not found.

async function insertDailyCondition(condition_id, athlete_id, sleep_quality, health, injury) {
    return await withOracleDB(async (connection) => {
        // Auto-generate condition_id if not provided
        const idResult = await connection.execute(
            `SELECT NVL(MAX(condition_id), 0) + 1 FROM DailyConditions`
        );
        const autoId = condition_id || idResult.rows[0][0];
        
        const athleteCheck = await connection.execute(
            `SELECT id FROM Athlete WHERE id = :athlete_id`, [athlete_id]
        );
        if (athleteCheck.rows.length === 0) {
            return { success: false, message: `No athlete found with ID ${athlete_id}.` };
        }
        try {
            await connection.execute(
                `INSERT INTO DailyConditions (condition_id, athlete_id, sleep_quality, health, injury)
                 VALUES (:id, :athlete_id, :sleep_quality, :health, :injury)`,
                { id: autoId, athlete_id, sleep_quality, health, injury },
                { autoCommit: true }
            );
            return { success: true, message: 'Condition record added!' };
        } catch (err) {
            return { success: false, message: err.message };
        }
    }).catch(err => ({ success: false, message: err.message }));
}

// UPDATE: DailyConditions
// athlete_id is a FK to Athlete (satisfies the FK non-PK attribute requirement)
// sleep_quality, health, injury are additional non-PK attributes
async function updateDailyCondition(condition_id, sleep_quality, health, injury) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE DailyConditions
             SET sleep_quality = :sleep_quality, health = :health, injury = :injury
             WHERE condition_id = :condition_id`,
            [sleep_quality, health, injury, condition_id],
            { autoCommit: true }
        );
        if (result.rowsAffected > 0) {
            return { success: true, message: 'Condition updated successfully!' };
        }
        return { success: false, message: 'No record found with that ID.' };
    }).catch(err => ({ success: false, message: 'Update failed: ' + err.message }));
}


// ----------------------------------------------------------
// UPDATE: Teams
// - team_name is a FK referencing TeamFormation (satisfies the FK/UNIQUE requirement)
// - team_size is the second non-PK attribute
// - fetchAllTeams() gives the user the list of existing teams to pick from

async function fetchAllTeams() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT team_id, team_name, team_size, formation
            FROM Teams
            ORDER BY team_id
        `);
        return result.rows;
    }).catch(() => []);
}

async function updateTeam(team_id, team_name, team_size) {
    return await withOracleDB(async (connection) => {

        const result = await connection.execute(
            `UPDATE Teams 
             SET team_name = :team_name, team_size = :team_size 
             WHERE team_id = :team_id`,
            [team_name, team_size, team_id],
            { autoCommit: true }
        );

        if (result.rowsAffected > 0) {
            return { success: true, message: 'Team updated successfully!' };
        }

        return { success: false, message: 'No team found with that ID.' };
    }).catch(err => ({
        success: false,
        message: 'Update failed: ' + err.message
    }));
}


// ----------------------------------------------------------
// SELECTION: Athlete with unlimited AND/OR clauses across all columns.
// filters: [{ column, operator, value, logic }]
//   column   : 'id' | 'name' | 'age' | 'height' | 'weight'
//   operator : '=' | '<' | '>' | '<=' | '>=' | '!=' | 'LIKE'
//   value    : user input string
//   logic    : 'AND' | 'OR'  (ignored for first filter)

async function selectionQuery(filters) {
    const allowedColumns = { id: 'id', name: 'name', age: 'age', height: 'height', weight: 'weight' };
    const allowedOps     = ['=', '<', '>', '<=', '>=', '!=', 'LIKE'];

    const validFilters = (filters || []).filter(
        f => allowedColumns[f.column] && allowedOps.includes(f.operator) && String(f.value).trim() !== ''
    );

    if (validFilters.length === 0) {
        return await withOracleDB(async (connection) => {
            const result = await connection.execute(
                'SELECT id, name, age, height, weight FROM Athlete ORDER BY id'
            );
            return result.rows;
        }).catch(() => []);
    }

    const bindVars = {};
    let whereClause = '';
    const numericCols = new Set(['id', 'age', 'height', 'weight']);

    validFilters.forEach((f, i) => {
        const col     = allowedColumns[f.column];
        const bindKey = `val${i}`;

        if (f.operator === 'LIKE') {
            bindVars[bindKey] = `%${f.value}%`;
        } else if (numericCols.has(f.column)) {
            bindVars[bindKey] = Number(f.value);
        } else {
            bindVars[bindKey] = String(f.value);
        }

        const condition = `${col} ${f.operator} :${bindKey}`;
        if (i === 0) {
            whereClause = condition;
        } else {
            const logic = f.logic === 'OR' ? 'OR' : 'AND';
            whereClause += ` ${logic} ${condition}`;
        }
    });

    const sql = `SELECT id, name, age, height, weight FROM Athlete WHERE ${whereClause} ORDER BY id`;

    return await withOracleDB(async (connection) => {
        const result = await connection.execute(sql, bindVars);
        return result.rows;
    }).catch(() => []);
}


// ----------------------------------------------------------
// PROJECTION: Athlete — user specifies WHICH columns to show AND their ORDER.
// The ordered column list is sent directly to Oracle — no client-side reordering.
// columns: string[] — user-specified order, e.g. ['name', 'id', 'weight']

async function projectionQuery(columns) {
    const allowedColumns = ['id', 'name', 'age', 'height', 'weight'];
    const safeColumns    = (columns || []).filter(c => allowedColumns.includes(c));
    if (safeColumns.length === 0) return { columns: [], rows: [] };

    // User order determines SELECT order — this is sent to Oracle as-is
    const sql = `SELECT ${safeColumns.join(', ')} FROM Athlete ORDER BY ${safeColumns[0]}`;

    return await withOracleDB(async (connection) => {
        const result = await connection.execute(sql);
        return { columns: safeColumns, rows: result.rows };
    }).catch(() => ({ columns: safeColumns, rows: [] }));
}


// ----------------------------------------------------------
// JOIN: Athlete + Participate + TrainingSession + Involve (4 tables)
// User must provide at least one WHERE value: sport_name and/or intensity.
// sport_name  : string to match against Involve.sport_name
// intensity   : 'High' | 'Medium' | 'Low' | 'Any'

async function joinAthleteSessionBySport(sport_name, intensity) {
    return await withOracleDB(async (connection) => {
        const conditions = [];
        const bindVars   = {};

        if (sport_name && sport_name.trim() !== '') {
            conditions.push(`LOWER(inv.sport_name) = LOWER(:sport_name)`);
            bindVars.sport_name = sport_name.trim();
        }
        if (intensity && intensity !== 'Any') {
            conditions.push(`ts.intensity = :intensity`);
            bindVars.intensity = intensity;
        }

        const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

        const sql = `
            SELECT a.name        AS athlete_name,
                   ts.session_date,
                   ts.session_time,
                   ts.intensity,
                   inv.sport_name,
                   ts.duration
            FROM Athlete          a
            JOIN Participate      pt  ON a.id          = pt.athlete_id
            JOIN TrainingSession  ts  ON pt.session_id = ts.session_id
            JOIN Involve          inv ON ts.session_id = inv.session_id
            ${where}
            ORDER BY a.name, ts.session_date
        `;

        const result = await connection.execute(sql, bindVars);
        return result.rows;
    }).catch(() => []);
}


// ----------------------------------------------------------
// QUERY 7: Aggregation with GROUP BY
// Average self-rating and total points per sport, across all sessions.
// Joins Performance + Involve, grouped by sport name.

async function aggregationGroupBy() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT   t.team_id,
                     t.team_name,
                     t.formation,
                     COUNT(DISTINCT i.athlete_id) AS athlete_count,
                     COUNT(DISTINCT f.session_id) AS session_count
            FROM     Teams    t
            JOIN     Includes i ON t.team_id = i.team_id
            JOIN     Forms    f ON t.team_id = f.team_id
            GROUP BY t.team_id, t.team_name, t.formation
            ORDER BY athlete_count DESC
        `);
        return result.rows;
    }).catch(() => []);
}


// ----------------------------------------------------------
// QUERY 8: Aggregation with HAVING
// Sports whose average self-rating (across all sessions) is strictly above 7.
// Uses HAVING to filter the grouped result.

async function aggregationHaving() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT   l.location_name,
                     lt.indoor_outdoor,
                     COUNT(o.session_id)  AS sessions_hosted
            FROM     Location     l
            JOIN     LocationType lt ON l.location_name  = lt.location_name
            JOIN     OccurAt      o  ON l.location_id    = o.location_id
            GROUP BY l.location_name, lt.indoor_outdoor
            HAVING   COUNT(o.session_id) > 1
            ORDER BY sessions_hosted DESC
        `);
        return result.rows;
    }).catch(() => []);
}

// QUERY 9: Nested Aggregation with GROUP BY
// Find sports whose average points/goals is >= the average of
// all sports' per-sport averages (i.e. "above-average sports").
// Inner query computes each sport's avg; outer query finds those
// at or above the global average of those per-sport averages.

async function nestedAggregation() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT a.id,
                   a.name,
                   COUNT(p.session_id) AS session_count
            FROM   Athlete     a
            JOIN   Participate p ON a.id = p.athlete_id
            GROUP BY a.id, a.name
            HAVING COUNT(p.session_id) >= (
                SELECT AVG(cnt) FROM (
                    SELECT COUNT(session_id) AS cnt
                    FROM   Participate
                    GROUP BY athlete_id
                )
            )
            ORDER BY session_count DESC
        `);
        return result.rows;
    }).catch(() => []);
}


// ----------------------------------------------------------
// QUERY 10: Division
// Find athletes who have participated in every sport that athlete ID 1
// has participated in.

async function divisionQuery() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT a.id, a.name
            FROM Athlete a
            WHERE NOT EXISTS (
                -- all sports in database
                SELECT s.name
                FROM Sport s

                MINUS

                -- sports played by this athlete
                SELECT inv.sport_name
                FROM Participate p
                JOIN Involve inv ON p.session_id = inv.session_id
                WHERE p.athlete_id = a.id
            )
            ORDER BY a.id
        `);

        return result.rows;
    }).catch(() => []);
}

async function updateSession(id, date, time, duration, intensity, sport, type) {
    return await withOracleDB(async (conn) => {
        // Update TrainingSession base fields
        const result = await conn.execute(`
            UPDATE TrainingSession
            SET session_date = TO_DATE(:newDate, 'YYYY-MM-DD'),
                session_time = :newTime,
                duration     = :newDuration,
                intensity    = :newIntensity
            WHERE session_id = :sid
        `, {
            newDate: date, newTime: time,
            newDuration: Number(duration), newIntensity: intensity, sid: id
        }, { autoCommit: true });

        // Update sport in Involve (delete + reinsert)
        if (sport) {
            await conn.execute(`DELETE FROM Involve WHERE session_id = :sid`, { sid: id });
            await conn.execute(
                `INSERT INTO Involve (session_id, sport_name) VALUES (:sid, :sport)`,
                { sid: id, sport },
                { autoCommit: true }
            );
        }

        // Update session type: remove from both, reinsert into correct one
        await conn.execute(`DELETE FROM GameSession   WHERE session_id = :sid`, { sid: id });
        await conn.execute(`DELETE FROM CasualSession WHERE session_id = :sid`, { sid: id });
        if (type && type.toLowerCase() === 'game') {
            await conn.execute(
                `INSERT INTO GameSession (session_id, competitive_level, rule_strictness, score)
                 VALUES (:sid, 'High', 'Strict', '0-0')`,
                { sid: id }, { autoCommit: true }
            );
        } else if (type && type.toLowerCase() === 'casual') {
            await conn.execute(
                `INSERT INTO CasualSession (session_id, spontaneity_level, social_focus, fun_priority)
                 VALUES (:sid, 'Medium', 'General', 'High')`,
                { sid: id }, { autoCommit: true }
            );
        }

        return { success: result.rowsAffected > 0 };
    }).catch(err => ({ success: false, message: err.message }));
}

async function deleteParticipation(athlete_id, session_id) {
    return await withOracleDB(async (conn) => {
        const result = await conn.execute(
            `DELETE FROM Participate WHERE athlete_id=:a AND session_id=:s`,
            { a: athlete_id, s: session_id },
            { autoCommit: true }
        );
        return result.rowsAffected > 0;
    });
}

async function updatePerformance(session_id, athlete_id, stat_name, points, rating) {
    return await withOracleDB(async (conn) => {
        await conn.execute(
            `MERGE INTO Performance p
            USING dual
            ON (p.session_id = :sid AND p.athlete_id = :aid)
            WHEN MATCHED THEN
                UPDATE SET points_goals = :points, self_rating = :rating, stat_name = :name
            WHEN NOT MATCHED THEN
                INSERT (athlete_id, session_id, stat_name, points_goals, self_rating)
                VALUES (:aid, :sid, :name, :points, :rating)`,
            { sid: Number(session_id), aid: Number(athlete_id), name: stat_name, points: Number(points), rating: Number(rating) },
            { autoCommit: true }
        );
        return { success: true };
    }).catch(err => {
        console.error('updatePerformance error:', err);
        return { success: false, message: err.message };
    });
}

async function updateLocation(session_id, location_id) {
    return await withOracleDB(async (conn) => {
        await conn.execute(
            `DELETE FROM OccurAt WHERE session_id=:sid`,
            { sid: session_id }
        );
        await conn.execute(
            `INSERT INTO OccurAt VALUES (:sid, :loc)`,
            { sid: session_id, loc: location_id },
            { autoCommit: true }
        );
        return { success: true };
    });
}

async function updateSessionTeam(session_id, team_id) {
    return await withOracleDB(async (conn) => {
        await conn.execute(`DELETE FROM Forms WHERE session_id=:sid`, { sid: session_id });
        await conn.execute(
            `INSERT INTO Forms VALUES (:sid, :tid)`,
            { sid: session_id, tid: team_id },
            { autoCommit: true }
        );
        return { success: true };
    });
}

async function fetchSessionAthletes(session_id) {
    return await withOracleDB(async (conn) => {
        const result = await conn.execute(`
            SELECT 
                pa.athlete_id,
                a.name,
                p.stat_name,
                p.points_goals,
                p.self_rating
            FROM Participate pa
            JOIN Athlete a 
                ON pa.athlete_id = a.id
            LEFT JOIN Performance p 
                ON p.session_id = pa.session_id
                AND p.athlete_id = pa.athlete_id
            WHERE pa.session_id = :sid
        `, { sid: session_id });

        return result.rows;
    }).catch(err => {
        console.error("fetchSessionAthletes ERROR:", err);
        return [];
    });
}

async function fetchAllLocations() {
    return await withOracleDB(async (conn) => {
        const result = await conn.execute(`
            SELECT location_id, location_name FROM Location
            ORDER BY location_id
        `);
        return result.rows;
    }).catch(() => []);
}

async function deleteSession(session_id) {
    return await withOracleDB(async (conn) => {
        try {
            // delete dependencies first
            await conn.execute(`DELETE FROM Participate WHERE session_id=:id`, { id: session_id });
            await conn.execute(`DELETE FROM Performance WHERE session_id=:id`, { id: session_id });
            await conn.execute(`DELETE FROM Involve WHERE session_id=:id`, { id: session_id });
            await conn.execute(`DELETE FROM GameSession WHERE session_id=:id`, { id: session_id });
            await conn.execute(`DELETE FROM CasualSession WHERE session_id=:id`, { id: session_id });
            await conn.execute(`DELETE FROM OccurAt WHERE session_id=:id`, { id: session_id });
            await conn.execute(`DELETE FROM Forms WHERE session_id=:id`, { id: session_id });

            // finally delete session
            const result = await conn.execute(
                `DELETE FROM TrainingSession WHERE session_id=:id`,
                { id: session_id },
                { autoCommit: true }
            );

            return { success: result.rowsAffected > 0 };

        } catch (err) {
            console.error(err);
            return { success: false, message: err.message };
        }
    });
}

module.exports = {
    testOracleConnection,
    fetchAllAthletes,
    insertParticipation,
    fetchAllSessions,
    fetchSessionParticipation,
    fetchAthletesForUpdate,
    updateAthlete,
    fetchAllDailyConditions,
    deleteDailyCondition,
    insertDailyCondition,
    updateDailyCondition,
    fetchAllTeams,
    updateTeam,
    selectionQuery,
    projectionQuery,
    joinAthleteSessionBySport,
    aggregationGroupBy,
    aggregationHaving,
    nestedAggregation,
    divisionQuery,
    insertAthlete,
    insertSession,
    deleteAthlete,
    fetchPositionsBySport,
    insertPosition,
    fetchPositionsForAthlete,
    fetchSessionsNotJoined,
    fetchAthleteCurrentSessions,
    updateSession,
    deleteParticipation,
    updatePerformance,
    updateLocation,
    updateSessionTeam,
    fetchSessionAthletes,
    fetchAllLocations,
    deleteSession,
    insertTeam
};