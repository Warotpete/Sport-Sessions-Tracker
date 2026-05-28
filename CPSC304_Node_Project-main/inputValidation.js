// this file contains input validation functions
function ParticipationInputValidation(req, res, next) {
    const athleteid = Number(req.body.athlete_id);
    const sessionid = Number(req.body.session_id);
    if (isNaN(athleteid) || isNaN(sessionid)) {
        return res.status(400).json({ error: 'athlete_id and session_id must be numbers.' });
    }
    next();
}

function AthleteInputValidation(req, res, next) {
    const id = Number(req.body.id);
    const age = (Number(req.body.age));
    const height = (Number(req.body.height));
    const weight = (Number(req.body.weight));
    const name = req.body.name;
    if ( typeof name !== 'string' || isNaN(id) || isNaN(age) || isNaN(height) || isNaN(weight)) {
        return res.status(400).json({ error: 'Invalid athlete input' });
    }
    next();
}

module.exports = { ParticipationInputValidation, AthleteInputValidation };