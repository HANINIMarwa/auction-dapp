@echo off
cd /d "%~dp0"

echo === Killing old node ===
call npx kill-port 8545
timeout /t 2 /nobreak

echo === Starting Hardhat Node ===
start "Hardhat Node" cmd /k "npx hardhat node"
timeout /t 5 /nobreak

echo === Deploying Contract ===
call npx hardhat run scripts/deploy.js --network localhost
if errorlevel 1 (
    echo Deployment failed.
    pause
    exit /b 1
)

echo === Copying ABI ===
if exist ..\auction-frontend\src\contracts (
    copy /Y artifacts\contracts\Auction.sol\Auction.json ..\auction-frontend\src\contracts\Auction.json
    echo === DONE! Check the address above and update App.js ===
) else (
    echo The auction-frontend project was not found, so the ABI was not copied.
)
pause
