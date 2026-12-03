# User stories for BMS Baseball Team Site

Team: BMS Baseball

The first two features are already built, so their stories are written here
as examples of what a finished story looks like. Every line below was checked
against the real site. Write your own stories for the other six features the
same way: a sentence with a "so that", then Given, When, Then.

## Hitting stats

As a baseball player, I want to see my hitting stats after every game, so that I can see if I am getting better.

  Given my coach entered the box score for a game
  When I open my page on the team site
  Then I see my batting average, hits, RBIs, and runs, and a line for every game

As a coach, I want to enter the box score from my phone right after the game, so that the stats are ready before the kids get home.

  Given the game is on the schedule
  When I tap a player and press plus or minus for each stat
  Then the box score saves and the team page updates

As a baseball player, I want to see the team leaders, so that I know who to cheer for and what to aim for.

  Given at least one game has stats
  When I open the team page
  Then I see the top three in batting average, on-base percentage, hits, RBIs, runs, and stolen bases

## Player list and positions

As a coach, I want to see every player and the positions they can play or will try, so that I can fill out a lineup.

  Given the players are on the roster
  When I open the team page
  Then I see each player's number, name, grade, the positions they play, and the positions they are willing to try
