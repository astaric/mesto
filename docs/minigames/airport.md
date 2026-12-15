# Airport and the sea island

A building on the country road (bottom row, `x: 4400`, stage `airport`, scene `Airport`, icon `airport-icon.svg`). A flight costs
`TICKET_PRICE` = 100 coins, or `TICKET_PRICE_WITH_PET` = 1000 when a pet follows you (`profile.petOwned`; the pet is drawn at the
counter). The ticket is bought from the seller (`ticket-seller.svg`) at the counter in the hall; the plane is not on screen until you have paid, then the scene switches to the runway and it takes off. `pay()` takes the coins or shakes the wallet; ◀ leaves without buying. After paying the plane takes off and the scene fades
to `SeaIsland`: an island where everything is from the sea (crab, shell, starfish, small fish, octopus) that pop up on the beach;
the island is big, with palms and sea and foam all round it; tap `ISLAND_GOAL` = 8 of them. Nothing can go wrong, so `win(3)`, no payout (the ticket was the price). The ✈ home button is always there: once all 8 are found it pulses and the plane flies you home with the win; pressed earlier it is the same as ◀. Rules in `airportLogic.ts`
(Phaser-free, tested); `SeaIsland` is only reachable from `Airport`, so it has no stage or door of its own.
