 
@echo off
echo === Killing old node ===
call npx kill-port 8545
timeout /t 2 /nobreak

echo === Starting Hardhat Node ===
start "Hardhat Node" cmd /k "npx hardhat node"
timeout /t 5 /nobreak

echo === Deploying Contract ===
npx hardhat run scripts/deploy.js --network localhost

echo === Copying ABI ===
copy /Y artifacts\contracts\Auction.sol\Auction.json ..\auction-frontend\src\contracts\Auction.json

echo === DONE! Check the address above and update App.js ===
pause