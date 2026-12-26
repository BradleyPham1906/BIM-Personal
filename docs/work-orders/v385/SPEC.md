# V385 design: three ready templates

Rank 6 of `docs/research/research-giraffe-snaptrude.md` part 6. The owner, 2026-12-26: "merge pull request 292, then build the three templates". The choices below are Claude's.

## Why

Giraffe found that close to half the people who opened its usage editor left without saving, and most who browsed its library imported nothing. Its answer was templates for the commonest jobs [G26]. Theirs set the uses and start with an empty map (its help pages for the residential, mixed use, industrial and use-a-template topics, read 2026-12-26). Ours also draw the first design, because the app already knows the lot and its limits.

## What a person sees

1. **Home, "Start from a template".** Three cards: Homes, Mixed use, Industrial. One press makes a new project with that kind kept in it, and opens the path's Site step, where the address goes. Templates the person saved from their own projects stand in the same row.
2. **The Mass step.** While nothing is drawn, its card has the same three under "Or start from a template". In a project made from one, that one is the step's button ("Draw a warehouse"), the other two are beside it, and so is **A plain mass**.
3. **What each draws**, in one undo step, inside the lot's limits when they are known:
   - **Homes:** storeys of homes, as many as the limits leave.
   - **Mixed use:** one storey of shops at the street, homes above it on the same outline.
   - **Industrial:** a one-storey warehouse, and a truck yard between the street and the docks, drawn as an outline.
4. A message says what stopped it, or that there was no room for the yard.

Work that is there is never replaced: with a design on the lot the templates are not offered, and the message points to a new option with an empty site. Nothing is removed.

## The rules

- **Uses.** Homes and shops are the project's own Residential and Retail, with whatever the person changed in them. **Warehouse** is new: 9 m floor to floor (29.5 ft), 95 % of gross as GFA, 85 % of that net. These are starting values, the ones Giraffe's industrial template starts with (P: its help page). It joins the project's uses only when the industrial template is used.
- **Mixed use.** The shops are one storey at their own height and ratio; the homes take what is left of the floor area ratio, the height and the storeys. Where only one storey fits it is shops.
- **The yard** is 41.1 m (135 ft) deep: 60 ft of apron and 75 ft to turn and park (P: Atlanta Regional Commission, Freight Design Guidelines, December 2024, "Dock Doors and Aprons", p. 40). It is on the street side, so trucks need no drive beside the building. It is measured from the front lot line.
- **No yard** when under 20 m of depth would be left for the building, or when the lot's shape would cut the building or the yard in pieces. The warehouse is then drawn without one, and that is said.
- **One use in the warehouse.** Offices beside it were built first and taken out: a building's level holds one use, so Make building refused the design. A template must go on to the next step. The 20 m above is Claude's own starting value.
- **A low limit.** Under a height limit below 9 m the warehouse is as high as the limit. Under 4.5 m none is drawn.
- **No lot yet.** Homes and shops get the square that Draw a mass uses. A warehouse gets 100 by 50 m and its yard.
- **No prices, no parking count.** No price comes with the app. The cars a district asks for are not in the lot rules, so no number is claimed.
- The card says that a template does not check whether the zoning allows the use.

## Not in it

Offices in the warehouse. Dock doors and truck bays. A parking layout (rank 11). A mix of home sizes. Rents for each use set up in the Pro forma.
