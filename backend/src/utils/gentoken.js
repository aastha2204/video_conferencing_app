const jwt=require('jsonwebtoken');

const gentoken=(userid)=>{

    const at=jwt.sign(
        {userid},
        "ACCESS_TOKEN_SECRET",
        {expiresIn: '15m'}
    );

    const rt=jwt.sign(
        {userid},
        "REFRESH_TOKEN_SECRET",
        {expiresIn: '7d'}
    );

    return {at, rt};
};

module.exports=gentoken;
