const ApiError = require("../utils/ApiError");

const validate = (schemas = {}) => {
    return (req, res, next) => {
        const errors = [];
        req.validated = {};

        const targets = [
            { key: "params", data: req.params },
            { key: "query", data: req.query },
            { key: "body", data: req.body ?? {} },
        ];

        for (const { key, data } of targets) {
            const schema = schemas[key];
            if (!schema) continue;

            const result = schema.safeParse(data);
            if (!result.success) {
                for (const issue of result.error.issues) {
                    errors.push({
                        location: key,
                        field: issue.path.join(".") || key,
                        message: issue.message,
                    });
                }
            } else {
                req.validated[key] = result.data;
                if (key === "body") {
                    req.body = result.data;
                }
            }
        }

        if (errors.length > 0) {
            return next(new ApiError(400, "Validation failed", errors));
        }

        next();
    };
};

module.exports = validate;
