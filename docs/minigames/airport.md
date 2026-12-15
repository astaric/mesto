# Airport and the sea island

A building on the country road (bottom row, `x: 4400`, stage `airport`, scene `Airport`, icon `airport-icon.svg`). A flight costs
`TICKET_PRICE` = 100 coins, or `TICKET_PRICE_WITH_PET` = 1000 when a pet follows you (`profile.petOwned`; the pet is drawn at the
counter). `pay()` takes the coins or shakes the wallet; ◀ leaves without buying. After paying the plane takes off and the scene fades
to `SeaIsland`: an island where everything is from the sea (crab, shell, starfish, small fish, octopus) that pop up on the beach;
tap `ISLAND_GOAL` = 8 of them. Nothing can go wrong, so `win(3)`, no payout (the ticket was the price). Rules in `airportLogic.ts`
(Phaser-free, tested); `SeaIsland` is only reachable from `Airport`, so it has no stage or door of its own.
