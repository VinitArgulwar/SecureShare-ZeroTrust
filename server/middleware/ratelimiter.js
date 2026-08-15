const rateLimit = require("express-rate-limit");

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        message: "Too Many Login Attempts. Please try again later"
    },
    standardHeaders: true,
    legacyHeaders: false
});

const registerLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 5,

    message: {
        message:
            "Too many registration attempts. Please try again later."
    },

    standardHeaders: true,

    legacyHeaders: false

});


const forgotPasswordLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 5,

    message: {
        message:
            "Too many password reset requests. Please try again later."
    },

    standardHeaders: true,

    legacyHeaders: false

});


module.exports = {
    loginLimiter,
    registerLimiter,
    forgotPasswordLimiter};