import jwt from "jsonwebtoken";

export const userAuth = async (req, res, send) => {
    const token = req.cookies.token;
    console.log("token", token);

    if (!token) {
        res.status(403).json({
            message: "Invalide credentials"
        });
        return;
    }
    const fetchUserCredentials = await jwt.verify(token, "Raj@2004");
    console.log("fetch id", fetchUserCredentials);
    req.userid = fetchUserCredentials.id;

    send();
}