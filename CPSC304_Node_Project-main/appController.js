const express = require('express');
const appService = require('./appService');
const { ParticipationInputValidation, AthleteInputValidation } = require('./inputValidation');
const router = express.Router();

// ----------------------------------------------------------
// EXISTING ROUTES (unchanged)

router.get('/check-db-connection', async (req, res) => {
    const isConnect = await appService.testOracleConnection();
    res.send(isConnect ? 'connected' : 'unable to connect');
});

router.get('/athletes', async (req, res) => {
    const athletes = await appService.fetchAllAthletes();
    res.json({ data: athletes });
});

// Add Athlete
router.post('/add-athlete', AthleteInputValidation, async (req, res) => {
    const { id, name, age, height, weight } = req.body;
    try {
        const result = await appService.insertAthlete(Number(id), name, Number(age), Number(height), Number(weight));
        if (result === true) {
            res.json({ success: true, message: 'Athlete is added' });
        } else if (typeof result === 'string') {
            res.status(500).json({ success: false, message: result });
        } else {
            res.status(500).json({ success: false, message: 'Cannot add athlete.' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Delete Athlete
router.delete('/athletes/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await appService.deleteAthlete(Number(id));
        if (result.success) {
            res.json({ success: true, message: 'Athlete deleted successfully.' });
        } else {
            res.status(400).json({ success: false, message: result.message || 'Delete failed.' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Add session
router.post('/add-session', async (req, res) => {
    const { session_id, session_date, session_time, duration, intensity, sport, type, athletes } = req.body;
        if (!athletes || athletes.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'At least one athlete is required.'
        });
    }
    if (!session_id || !session_date || !session_time || !duration || !intensity || !sport || !type) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    if (isNaN(Number(session_id)) || isNaN(Number(duration))) {
        return res.status(400).json({ success: false, message: 'Session ID and duration must be numbers.' });
    }
    try {
        const result = await appService.insertSession(
            Number(session_id),
            session_date,
            session_time,
            Number(duration),
            intensity,
            sport,
            type,
            athletes
        );
        if (result.success) {
            res.json({ success: true, message: 'Session added successfully!' });
        } else {
            res.status(400).json({ success: false, message: result.message || 'Failed to add session.' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
});

router.post('/add-team', async (req, res) => {
    const { team_id, team_name, team_size, formation } = req.body;

    if (!team_id || !team_name || !formation || isNaN(Number(team_size))) {
        return res.status(400).json({
            success: false,
            message: 'team_id, team_name, formation, team_size required.'
        });
    }

    const result = await appService.insertTeam(
        Number(team_id),
        team_name,
        Number(team_size),
        formation
    );

    res.status(result.success ? 200 : 400).json(result);
});

router.delete('/sessions/:id', async (req, res) => {
    const id = Number(req.params.id);

    const result = await appService.deleteSession(id);

    res.json(result);
});

router.post('/insert-participation', ParticipationInputValidation, async (req, res) => {
    const { athlete_id, session_id } = req.body;
    try {
        const result = await appService.insertParticipation(athlete_id, session_id);
        if (result) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false });
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.get('/sessions', async (req, res) => {
    const sessions = await appService.fetchAllSessions();
    res.json({ data: sessions });
});

router.get('/session-participation', async (req, res) => {
    const data = await appService.fetchSessionParticipation();
    res.json({ data });
});

router.get('/athletes-for-update', async (req, res) => {
    const athletes = await appService.fetchAthletesForUpdate();
    res.json({ data: athletes });
});

router.post('/update-athlete', async (req, res) => {
    const { id, age, height, weight } = req.body;
    if (!id || isNaN(Number(age)) || isNaN(Number(height)) || isNaN(Number(weight))) {
        return res.status(400).json({ success: false, message: 'Invalid input values.' });
    }
    const result = await appService.updateAthlete(
        Number(id), Number(age), Number(height), Number(weight)
    );
    if (result) {
        res.json({ success: true, message: 'Athlete updated successfully!' });
    } else {
        res.status(500).json({ success: false, message: 'Update failed. Athlete not found.' });
    }
});

router.get('/daily-conditions', async (req, res) => {
    const data = await appService.fetchAllDailyConditions();
    res.json({ data });
});

router.delete('/delete-condition/:id', async (req, res) => {
    const condition_id = Number(req.params.id);
    if (isNaN(condition_id)) {
        return res.status(400).json({ success: false, message: 'Invalid condition ID.' });
    }
    const result = await appService.deleteDailyCondition(condition_id);
    if (result) {
        res.json({ success: true, message: 'Condition record deleted successfully!' });
    } else {
        res.status(500).json({ success: false, message: 'Delete failed. Record not found.' });
    }
});


// ----------------------------------------------------------
// INSERT: DailyConditions
// POST /daily-conditions
// Body: { condition_id, athlete_id, sleep_quality, health, injury }
// Returns descriptive error if FK (athlete_id) doesn't exist.

router.post('/daily-conditions', async (req, res) => {
    const { athlete_id, sleep_quality, health, injury } = req.body;
    if (!athlete_id || !sleep_quality || !health) {
        return res.status(400).json({ success: false, message: 'athlete_id, sleep_quality, and health are required.' });
    }
    const result = await appService.insertDailyCondition(
        null, Number(athlete_id), sleep_quality, health, injury || 'None'
    );
    res.status(result.success ? 200 : 400).json(result);
});

router.get('/sessions-not-joined/:athlete_id', async (req, res) => {
    const data = await appService.fetchSessionsNotJoined(Number(req.params.athlete_id));
    res.json({ data });
});

router.get('/athlete-sessions/:athlete_id', async (req, res) => {
    const data = await appService.fetchAthleteCurrentSessions(Number(req.params.athlete_id));
    res.json({ data });
});

// UPDATE: DailyConditions
// PUT /daily-conditions/:id
router.put('/daily-conditions/:id', async (req, res) => {
    const condition_id = Number(req.params.id);
    const { sleep_quality, health, injury } = req.body;
    if (isNaN(condition_id) || !sleep_quality || !health) {
        return res.status(400).json({ success: false, message: 'condition_id, sleep_quality and health are required.' });
    }
    const result = await appService.updateDailyCondition(condition_id, sleep_quality, health, injury || 'None');
    res.status(result.success ? 200 : 400).json(result);
});

// ----------------------------------------------------------
// UPDATE: Teams
// GET /teams            — fetch all teams (so user can see options)
// GET /team-formations  — fetch valid TeamFormation names for the dropdown
// PUT /teams/:id        — update a team's name and size

router.get('/teams', async (req, res) => {
    const data = await appService.fetchAllTeams();
    res.json({ data });
});

router.put('/teams/:id', async (req, res) => {
    const team_id   = Number(req.params.id);
    const { team_name, team_size } = req.body;

    if (isNaN(team_id)) {
        return res.status(400).json({ success: false, message: 'Invalid team ID.' });
    }
    if (!team_name || isNaN(Number(team_size))) {
        return res.status(400).json({ success: false, message: 'team_name and team_size are required.' });
    }

    const result = await appService.updateTeam(team_id, team_name, Number(team_size));
    res.status(result.success ? 200 : 400).json(result);
});


// ----------------------------------------------------------
// SELECTION: Athlete
// POST /selection
// Body: { filters: [{ column, operator, value, logic }] }
// logic = 'AND' | 'OR'  (first filter's logic is ignored)

router.post('/selection', async (req, res) => {
    const { filters } = req.body;
    if (!Array.isArray(filters)) {
        return res.status(400).json({ success: false, message: 'filters must be an array.' });
    }
    const rows = await appService.selectionQuery(filters);
    res.json({ success: true, data: rows });
});


// ----------------------------------------------------------
// PROJECTION: Athlete
// POST /projection
// Body: { columns: ['name', 'id', 'weight', ...] }  — order matters, sent to DB as-is

router.post('/projection', async (req, res) => {
    const { columns } = req.body;
    if (!Array.isArray(columns) || columns.length === 0) {
        return res.status(400).json({ success: false, message: 'columns must be a non-empty array.' });
    }
    const result = await appService.projectionQuery(columns);
    res.json({ success: true, ...result });
});


// ----------------------------------------------------------
// JOIN: Athlete + Session + Sport
// GET /join-athlete-sessions?sport=Soccer&intensity=High
// At least one query param required.

router.get('/join-athlete-sessions', async (req, res) => {
    const { sport, intensity } = req.query;

    if ((!sport || sport.trim() === '') && (!intensity || intensity === 'Any')) {
        return res.status(400).json({
            success: false,
            message: 'Provide at least a sport name or an intensity level to filter by.'
        });
    }

    const data = await appService.joinAthleteSessionBySport(sport || '', intensity || 'Any');
    res.json({ success: true, data });
});


// ----------------------------------------------------------
// QUERY 7: Aggregation with GROUP BY
// GET /analytics/group-by

router.get('/analytics/group-by', async (req, res) => {
    const data = await appService.aggregationGroupBy();
    res.json({ data });
});

// ----------------------------------------------------------
// QUERY 8: Aggregation with HAVING
// GET /analytics/having

router.get('/analytics/having', async (req, res) => {
    const data = await appService.aggregationHaving();
    res.json({ data });
});

// ----------------------------------------------------------
// QUERY 9: Nested Aggregation with GROUP BY
// GET /analytics/nested-aggregation

router.get('/analytics/nested-aggregation', async (req, res) => {
    const data = await appService.nestedAggregation();
    res.json({ data });
});

// ----------------------------------------------------------
// QUERY 10: Division
// GET /analytics/division

router.get('/analytics/division', async (req, res) => {
    const data = await appService.divisionQuery();
    res.json({ data });
});

// POSITION MANAGEMENT

router.get('/positions-by-sport', async (req, res) => {
    const { sport } = req.query;
    const data = await appService.fetchPositionsBySport(sport);
    res.json({ data });
});

router.post('/add-position', async (req, res) => {
    const { athlete_id, position_id } = req.body;

    if (!athlete_id || !position_id) {
        return res.status(400).json({
            success: false,
            message: 'athlete_id and position_id are required.'
        });
    }

    const success = await appService.insertPosition(
        Number(athlete_id),
        Number(position_id)
    );

    res.json({
        success,
        message: success ? 'Position added!' : 'Failed to add position.'
    });
});

router.get('/athlete-positions', async (req, res) => {
    const { athlete_id } = req.query;

    if (!athlete_id) {
        return res.status(400).json({
            success: false,
            message: 'athlete_id is required.'
        });
    }

    const data = await appService.fetchPositionsForAthlete(Number(athlete_id));
    res.json({ data });
});

// UPDATE SESSION
router.put('/sessions/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { date, time, duration, intensity, sport, type } = req.body;
    const result = await appService.updateSession(id, date, time, duration, intensity, sport, type);
    res.json(result);
});

// REMOVE PARTICIPATION
router.delete('/participation', async (req, res) => {
    const { athlete_id, session_id } = req.body;
    const result = await appService.deleteParticipation(athlete_id, session_id);
    res.json({ success: result });
});

// UPDATE PERFORMANCE
router.put('/performance', async (req, res) => {
    const { session_id, athlete_id, stat_name, points, rating } = req.body;
    const result = await appService.updatePerformance(session_id, athlete_id, stat_name, points, rating);
    res.json(result);
});

// UPDATE LOCATION
router.put('/session-location', async (req, res) => {
    const { session_id, location_id } = req.body;
    const result = await appService.updateLocation(session_id, location_id);
    res.json(result);
});

// UPDATE TEAM
router.put('/session-team', async (req, res) => {
    const { session_id, team_id } = req.body;
    const result = await appService.updateSessionTeam(session_id, team_id);
    res.json(result);
});

router.get('/session-athletes', async (req, res) => {
    const { session_id } = req.query;
    const data = await appService.fetchSessionAthletes(session_id);
    res.json({ data });
});

router.get('/locations', async (req, res) => {
    const data = await appService.fetchAllLocations();
    res.json({ data });
});

module.exports = router;