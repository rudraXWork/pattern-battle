# Phones and tablets

| | Phone | Tablet | Computer |
|---|---|---|---|
| Practice | yes | yes | yes |
| Casual rooms | yes, without fullscreen | yes | yes |
| Ranked rooms | no | yes | yes |

- Ranked rooms are refused for phones when creating, joining, readying up and submitting (`backend/src/device.js`), and the interface explains why. The check relies on what the browser says about itself, so "desktop site" gets past it.
- In casual rooms on a phone, only leaving the page (another tab or app) alerts the other players. The keyboard and notification shade do not.
- Touch devices get `TouchEditor`, a native text area with a row of code keys and automatic indentation, because Monaco does not support mobile browsers. It has no syntax colouring.
- Below the `lg` breakpoint a live battle shows one pane at a time (Problem, Code, Scores) with the timer always visible, and the roadmap map becomes a list below `md`.
