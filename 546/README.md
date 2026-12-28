# Encascada · Waterfall calculator

70 screenshots for [PR #546](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/546). The current views use [85f63424f](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/85f63424f6ed196242d9e51acac1712da2feeeab). The two original article views show #537. Select a picture to inspect it at full size.

Full-window views show the paused WaterfallSim desktop in Chrome. SwiftShader renders the WebGPU background at reduced resolution and the interface at full size. Close-ups show the Lit components at desktop, tablet and phone widths.

![The Waterfall calculator page in Encascada, over the paused waterfall](./window-calculator.png)

## Finding the calculator

Search Apps for “waterfall calculator” to find Encascada. Choose Calculator in the book, next to Options. The example in the Niagara Falls article has its own inputs.

| Encascada in Apps search | The button in Contents |
| --- | --- |
| ![Encascada in Apps search](./window-search.png) | ![The button in Contents](./window-contents.png) |

| Sloping ledge in Encascada | Scrolled down to the speed graph |
| --- | --- |
| ![Sloping ledge in Encascada](./window-ledge.png) | ![Scrolled down to the speed graph](./window-data.png) |

| Open the Niagara Falls article | The Niagara example in the same book |
| --- | --- |
| ![Open the Niagara Falls article](./window-niagara.png) | ![The Niagara example in the same book](./window-embedded.png) |

## The book toolbar on desktop and phone

The book keeps the same controls at narrow widths. In portrait orientation the reading tabs move to a second row.

| Desktop Contents | Desktop calculator |
| --- | --- |
| ![Desktop Contents](./toolbar-contents-998.png) | ![Desktop calculator](./toolbar-998.png) |

| Phone Contents | Phone calculator |
| --- | --- |
| ![Phone Contents](./toolbar-contents-320.png) | ![Phone calculator](./toolbar-320.png) |

| Rivers and cascades on desktop | Rivers and cascades on a phone |
| --- | --- |
| ![Rivers and cascades on desktop](./rivers.png) | ![Rivers and cascades on a phone](./rivers-phone.png) |

**The toolbar on a short landscape screen**

![The toolbar on a short landscape screen](./landscape.png)

## From the bottom of Diagrams

Scroll to the last two diagrams, open Calculator and set the drop to 18 m. Back returns to the same scroll position. Forward restores the edit.

| Last row of diagrams | An 18 m drop in the same window |
| --- | --- |
| ![Last row of diagrams](./diagrams.png) | ![An 18 m drop in the same window](./from-diagrams.png) |

## How much water

These matching views show the article on #537, the added button and the optional worksheet in the article. The viewports are 998 × 575 and 320 × 568.

| Desktop before the calculator | Desktop with Calculator in the toolbar |
| --- | --- |
| ![Desktop before the calculator](./before-river-998.png) | ![Desktop with Calculator in the toolbar](./embed-closed-998.png) |

| Phone before the calculator | Phone with Calculator in the toolbar |
| --- | --- |
| ![Phone before the calculator](./before-river-320.png) | ![Phone with Calculator in the toolbar](./embed-closed-320.png) |

| Working in the article on desktop | Working in the article on a phone |
| --- | --- |
| ![Working in the article on desktop](./embed-open-998.png) | ![Working in the article on a phone](./embed-open-320.png) |

## Niagara and Yosemite

The Niagara example states a flow assumption. Yosemite supplies the height of one drop. The remaining inputs are illustrative.

| Niagara Falls article | Horseshoe Falls assumptions |
| --- | --- |
| ![Niagara Falls article](./niagara-article.png) | ![Horseshoe Falls assumptions](./niagara-worksheet.png) |

| Yosemite Falls article | Upper fall only |
| --- | --- |
| ![Yosemite Falls article](./yosemite-article.png) | ![Upper fall only](./yosemite-worksheet.png) |

| Niagara flow and pool results | Isolated spray beside the Yosemite sheet |
| --- | --- |
| ![Niagara flow and pool results](./niagara-readings.png) | ![Isolated spray beside the Yosemite sheet](./yosemite-spray.png) |

## Using the worksheet while reading

Change the drop or move the gold probe. Folding and reopening a worksheet on the same page preserves the changes.

| Drawdown at the brink | Doubling the example drop to 12.8 m |
| --- | --- |
| ![Drawdown at the brink](./brink-folded.png) | ![Doubling the example drop to 12.8 m](./brink-taller.png) |

| First contact below a sloping ledge | Laboratory sheet at the end of flight |
| --- | --- |
| ![First contact below a sloping ledge](./ledge-worksheet.png) | ![Laboratory sheet at the end of flight](./laboratory-worksheet.png) |

**Laboratory sheet with 60% assumed air at entry**

![Laboratory sheet with 60% assumed air at entry](./laboratory-readings.png)

## Calculating from flow or depth

The gold dot moves from release to impact. The second pair starts with a measured brink depth of half a meter.

| At the lip | At first contact |
| --- | --- |
| ![At the lip](./flow-lip.png) | ![At first contact](./flow-entry.png) |

| Inverting a brink depth | Discharge and entry results |
| --- | --- |
| ![Inverting a brink depth](./brink-depth.png) | ![Discharge and entry results](./depth-readings.png) |

## Calculating from speed or throw

The first pair uses a supplied velocity. The second pair solves for the velocity needed to reach a measured landing point.

| Laboratory release speed | Edited inputs with a downward launch |
| --- | --- |
| ![Laboratory release speed](./lab-launch.png) | ![Edited inputs with a downward launch](./measured-angle.png) |

| Five meters of throw | Eleven meters of throw |
| --- | --- |
| ![Five meters of throw](./inverse-throw.png) | ![Eleven meters of throw](./inverse-long.png) |

## Air and flow uncertainty

With the same discharge and drop, adding 60% air changes the estimated envelope from 88.38 to 220.9 mm. The equivalent liquid thickness stays at 88.38 mm. The Horseshoe example below varies discharge by 30%.

| Without added air | With 60% air at entry |
| --- | --- |
| ![Without added air](./air-0.png) | ![With 60% air at entry](./air-60.png) |

| The 51 m example | Sensitivity to a 30% change in flow |
| --- | --- |
| ![The 51 m example](./horseshoe.png) | ![Sensitivity to a 30% change in flow](./horseshoe-bounds.png) |

## Sheet, spray and data table

Follow the drop in still air and compare its downward speed with that of the sheet. The full table gives 101 positions.

| 0.5 mm drop at entry | 5 mm drop partway down |
| --- | --- |
| ![0.5 mm drop at entry](./mist-plot.png) | ![5 mm drop partway down](./drop-plot.png) |

**The last rows of the speed table**

![The last rows of the speed table](./speed-table.png)

## What the worksheet can tell you

The first pair stops the calculation. The second pair keeps the readings and explains where an estimate extends beyond its range.

| Inadequate free drop | Throw incompatible with the launch angle |
| --- | --- |
| ![Inadequate free drop](./shallow-drop.png) | ![Throw incompatible with the launch angle](./impossible.png) |

| Upper flow beyond the applicable geometry | Pool beyond the comparison range |
| --- | --- |
| ![Upper flow beyond the applicable geometry](./upper-limit.png) | ![Pool beyond the comparison range](./deep-pool.png) |

## Equations and sources

The worksheet shows the assumptions, units, limits and 14 references.

| From release to the pool | Studies, data and references |
| --- | --- |
| ![From release to the pool](./equations.png) | ![Studies, data and references](./sources.png) |

## Inside Encascada on a phone

At 390 px wide the flight appears above the inputs.

| Start in the article | Open the worksheet | Inspect the assumptions |
| --- | --- | --- |
| ![Start in the article](./phone-niagara.png) | ![Open the worksheet](./phone-niagara-flight.png) | ![Inspect the assumptions](./phone-niagara-controls.png) |

| Ribbons, holes and beads | When a waterfall strikes a ledge |
| --- | --- |
| ![Ribbons, holes and beads](./phone-laboratory.png) | ![When a waterfall strikes a ledge](./phone-ledge.png) |

## Phone controls and results

The narrow layout keeps the field units, warnings and graph controls in the worksheet.

| Measured depth | Measured throw | Inferred speed and pool results |
| --- | --- | --- |
| ![Measured depth](./phone-brink-fields.png) | ![Measured throw](./phone-inverse-fields.png) | ![Inferred speed and pool results](./phone-inverse-results.png) |

| Empty width | After Reset |
| --- | --- |
| ![Empty width](./phone-invalid.png) | ![After Reset](./phone-reset.png) |

| Speed plot | The first rows of the table |
| --- | --- |
| ![Speed plot](./phone-speed-graph.png) | ![The first rows of the table](./phone-speed-table.png) |

| Equations | All 14 references |
| --- | --- |
| ![Equations](./phone-equations.png) | ![All 14 references](./phone-research.png) |

## Tablet layouts

The Calculator page and the article use the same controls.

| Sloping ledge | Yosemite article |
| --- | --- |
| ![Sloping ledge](./tablet-calculator.png) | ![Yosemite article](./tablet-yosemite.png) |
