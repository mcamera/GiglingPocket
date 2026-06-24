# Feature Specification: Animated final standings reveal

**Feature Branch**: `009-animated-final-standings`  
**Created**: 2026-06-24  
**Status**: Draft  
**Input**: User description: "gostaria de refatorar a tela de final standings. assim que ela for carregada, a lista dos participantes será populada na tela com uma animaçao vinda de baixo para cima. assim que o primeiro colocado for posicionado na tela, o segundo vem e assim sucessivamente. para os tres primeiros colocados a velocidade é um pouco menor, para dar tempo da pessoa ver quem realmente ganhou e a partir do quarto colocado ela vai sendo populada na tela mais rapidamente. para os 3 primeiros, mantemos as mesmas informacoes atuais, porem acrescentadas do tempo total da corrida para o primeiro (com maior enfase), e o delta de tempo em segundos do segundo colocado para po primeiro e a mesma coisa para o terceiro colocado. a partir do quarto colocado somente mostra a posicao, o nome do player e o delta de tempo para o primeiro colocado. Os tres primeiros colocados ganham uma posicao de destaque, fonte mais bonta, sendo uma borda dourada para o primeiro, prata para o segundo e bronze para o terceiro. se a nossa fonte tiver algum simbolo de medalha, acrecente tambem logo a esquerda da informacao de posicao dele. a musica final-standings continua do jeito que já está sem alteracoes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Suspenseful sequential reveal of the standings (Priority: P1)

When the final standings screen appears at the end of a race, the result list is not shown all at once. Instead, each finisher animates into place one at a time, sliding up from the bottom of the list area, starting with the 1st-placed gigling, then 2nd, then 3rd, and so on down the order. The top three appear with a deliberately slower cadence so the viewer can register who actually won and who made the podium, then the reveal accelerates from 4th place onward until every finisher is on screen.

**Why this priority**: This is the core of the refactor — turning a flat list into a dramatic, paced reveal is the primary value the user asked for. Everything else (podium styling, timing details) builds on this sequenced presentation.

**Independent Test**: Finish (or replay) a race, open the final standings, and observe that entries appear sequentially from 1st to last with a slide-up motion, the top three appearing noticeably slower than the rest. Delivers the suspenseful payoff on its own even before podium styling is applied.

**Acceptance Scenarios**:

1. **Given** a completed race with results, **When** the final standings screen is shown, **Then** the list starts empty and entries appear one after another in finishing order, each sliding in from below.
2. **Given** the reveal is in progress, **When** the 1st, 2nd, and 3rd entries appear, **Then** the delay between each of these is longer than the delay between subsequent entries (4th onward).
3. **Given** the reveal has started, **When** it finishes, **Then** all finishers are visible in the correct order and the list is stable (no further motion).
4. **Given** the user has a reduced-motion preference enabled, **When** the screen is shown, **Then** the full standings appear without the slide-up/sequencing animation (shown immediately or near-immediately).

---

### User Story 2 - Podium emphasis for the top three (Priority: P1)

The top three finishers are visually elevated above the rest of the field. Each podium entry uses a more prominent, attractive presentation and carries a distinct accent: a gold border for 1st place, silver for 2nd, and bronze for 3rd. If the screen's font provides a medal glyph, a medal symbol is shown immediately to the left of the position for each of the three podium entries.

**Why this priority**: The podium distinction is essential to communicating the result hierarchy and is explicitly requested alongside the reveal. Without it the reveal lands on an undifferentiated list.

**Independent Test**: Open a final standings screen and confirm the first three rows are visually distinct from the rest, with gold/silver/bronze accents in that order and (where the font supports it) a medal symbol beside each podium position.

**Acceptance Scenarios**:

1. **Given** a standings screen with at least three finishers, **When** it is displayed, **Then** the 1st entry has a gold accent border, the 2nd a silver accent border, and the 3rd a bronze accent border.
2. **Given** the podium entries are shown, **When** the font supports a medal glyph, **Then** a medal symbol appears to the left of the position for each of the top three.
3. **Given** the podium entries are shown, **When** compared to entries from 4th place onward, **Then** the podium rows are visually more prominent (more emphasis / refined typography).

---

### User Story 3 - Timing details on the result (Priority: P2)

The standings communicate not just order but performance. The 1st-placed finisher displays the total race time with strong emphasis. The 2nd- and 3rd-placed finishers each display their time gap (delta, in seconds) behind the 1st-placed finisher. From 4th place onward, each entry shows only the position, the player name, and the time gap behind the 1st-placed finisher — the additional details carried by the podium entries are omitted for these rows.

**Why this priority**: The timing data deepens the result's meaning but is layered on top of the reveal and podium presentation; the screen is already coherent and valuable without it, so it ranks just below the visual stories.

**Independent Test**: Open a final standings screen after a race and verify that the winner shows a prominent total time, 2nd/3rd show a "+seconds" gap behind the winner, and 4th-and-below rows show only position, player name, and gap behind the winner.

**Acceptance Scenarios**:

1. **Given** the standings are shown, **When** viewing the 1st-place entry, **Then** the total race time is displayed and is the most emphasized timing value on screen.
2. **Given** the standings are shown, **When** viewing the 2nd- and 3rd-place entries, **Then** each shows its time gap behind 1st place expressed in seconds.
3. **Given** the standings are shown, **When** viewing entries from 4th place onward, **Then** each shows only position, player name, and the time gap behind 1st place — and not the rarity/faction or other podium-only details.
4. **Given** a finisher's timing data is unavailable, **When** that entry is shown, **Then** the timing field is gracefully omitted (no error, no placeholder garbage) while position and name still display.

---

### Edge Cases

- **Fewer than three finishers**: With one or two finishers, only the available podium ranks receive accents (e.g., a single finisher gets only the gold treatment). The reveal still sequences whatever entries exist.
- **Cancelled race**: The screen continues to indicate a cancelled race. If results/order are unavailable, the existing "results unavailable" / cancelled messaging is preserved and the reveal animation is skipped.
- **Medal image fails to load**: If a medal image cannot be displayed, the podium accents (gold/silver/bronze) still apply and no broken-image placeholder is shown.
- **Large field**: With many finishers, the accelerated cadence from 4th place onward keeps the total reveal time reasonable and the list remains scrollable to reach lower positions.
- **Timing data missing for the winner**: If the winner's total time cannot be determined, the total-time emphasis is omitted and deltas (which depend on it) are also omitted, while ranks and names still display.
- **User leaves before reveal completes**: Navigating back (B) during the reveal exits cleanly without leaving the animation in a stuck state.
- **Ties / identical times**: When two finishers share the same time, their gap to 1st reads as the same value and ordering follows the provided rank.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When the final standings screen becomes visible, the system MUST reveal finishers sequentially in finishing order (1st first, then 2nd, and so on), rather than displaying the whole list at once.
- **FR-002**: Each finisher entry MUST animate into its position with an upward (bottom-to-top) slide-in motion.
- **FR-003**: The system MUST use a slower reveal cadence for the top three finishers and a faster cadence for finishers from 4th place onward.
- **FR-004**: The system MUST visually distinguish the top three finishers from the rest of the field with a more prominent, refined presentation.
- **FR-005**: The system MUST apply a gold accent border to 1st place, a silver accent border to 2nd place, and a bronze accent border to 3rd place.
- **FR-006**: The system MUST display a medal symbol immediately to the left of the position indicator for each of the top three, using the dedicated medal images provided for this feature (gold for 1st, silver for 2nd, bronze for 3rd). The medal images MUST be displayed with a transparent background (no magenta fill).
- **FR-007**: For the top three finishers, the system MUST retain the information currently shown for standings entries (player/gigling name and the existing descriptive details).
- **FR-008**: The system MUST display the total race time for the 1st-placed finisher with the strongest visual emphasis among timing values.
- **FR-009**: The system MUST display, for the 2nd- and 3rd-placed finishers, their time gap (in seconds) behind the 1st-placed finisher.
- **FR-010**: For finishers from 4th place onward, the system MUST display only the position, the player name, and the time gap (in seconds) behind the 1st-placed finisher — omitting the podium-only details.
- **FR-011**: The system MUST keep the existing final-standings background music behavior unchanged (no changes to track selection, timing, or playback as part of this feature).
- **FR-012**: The system MUST honor the user's reduced-motion preference by presenting the standings without the sequential slide-in animation when reduced motion is enabled.
- **FR-013**: The system MUST handle missing timing data gracefully, omitting affected timing fields while still showing position and name.
- **FR-014**: The system MUST allow the user to leave the standings screen (back action) at any point, including mid-reveal, without errors or a stuck animation state.
- **FR-015**: The reveal animation MUST play once per standings presentation and settle into a static, fully-populated list when complete.

### Key Entities *(include if feature involves data)*

- **Standing entry**: A single finisher's result line. Attributes: finishing position/rank, player (owner) name, gigling display name, existing descriptive details (e.g., rarity/faction) for podium entries, finish time, and time gap behind the winner. Tier classification: podium (ranks 1–3) vs. field (rank 4+).
- **Reveal sequence**: The ordered, paced presentation of standing entries — order (by rank), per-entry timing (slower for ranks 1–3, faster for 4+), and completion state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On every completed race, opening the final standings produces a sequential reveal in correct finishing order with no entries missing or out of order.
- **SC-002**: In 100% of standings with three or more finishers, the 1st/2nd/3rd entries display gold/silver/bronze accents respectively and are visibly more prominent than 4th-and-below rows.
- **SC-003**: The 1st-place total time and the 2nd/3rd gaps-behind-winner are present and legible in 100% of standings where timing data is available.
- **SC-004**: A viewer can identify the winner, the podium, and each podium finisher's relative gap within the reveal without re-reading or scrolling for the top three.
- **SC-005**: The top-three portion of the reveal is paced slowly enough for a viewer to register the podium (perceptibly slower than the remaining entries), while the full reveal of a typical field completes within a few seconds.
- **SC-006**: With reduced motion enabled, the standings are fully readable immediately with no sequencing or slide animation.
- **SC-007**: No errors or visual artifacts occur for edge cases (fewer than three finishers, missing timing data, cancelled race, or a medal image failing to load).

## Assumptions

- **Existing data reused**: Finishing order is taken from the existing race result standings. Total race time and per-finisher gaps are derived from existing race replay/tick data (the recorded finishing tick and the race's seconds-per-tick), not from a new data source.
- **Gap definition**: All time gaps for ranks 2 and below are expressed relative to the 1st-placed finisher's total time, in seconds.
- **Default cadence**: Reasonable default reveal timings are chosen so the top three are perceptibly slower (roughly on the order of a second or less each) and the remainder is brisk; exact values are tuning details left to implementation.
- **Medal symbol source**: The medal symbols are the dedicated images supplied for this feature (`public/scene/gold.png`, `silver.png`, `bronze.png`), created with a magenta `#FF00FF` background. They are processed once during implementation — keyed to transparent and downscaled to a small (KB-range) size, overwriting the originals.
- **Styling scope**: "More attractive font / refined typography" for the podium is achieved within the existing theming/skin system; no new font family is required.
- **Scope boundary**: This feature changes only the final standings presentation (layout, sequencing, timing display, podium styling). It does not alter race simulation, results computation, navigation, or audio behavior.
- **Reduced-motion source**: The user's reduced-motion preference is read from the existing preference store already used elsewhere in the app.
