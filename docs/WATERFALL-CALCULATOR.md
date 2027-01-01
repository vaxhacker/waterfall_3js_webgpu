# Waterfall Calculator

Open **Apps → Educational → [Encascada](ENCASCADA.md)** and choose **Calculator** next to **Options**. Searching Apps for **waterfall calculator** also finds the book. Use **Back** to return to your reading and **Forward** to pick up the worksheet. Your edits last while the book stays open.

In articles such as **Drawdown at the brink**, unfold **Waterfall calculator** to work a separate example. Closing the fold and reopening it keeps your edits on that page. Changing articles starts a fresh example. The worksheet leaves the scene alone.

![The Calculator button opens a free overfall profile beside its inputs in Encascada](reviews/waterfall-calculator/toolbar-998.png)

## Where does the water land?

Start with **Free overfall**. A rectangular channel 3.9 m wide carries 4 m³/s over a 6.4 m drop. The ideal sheet lands 3.449 m out after 1.142 s. The vertical component of its velocity at the pool is 11.21 m/s. Its total speed is 11.61 m/s because it still has the 3.019 m/s horizontal component it started with.

Move **Distance below the lip** from one end to the other. The gold point follows the center of the sheet. The liquid thickness drops from 339.7 to 88.38 mm as speed increases. The drawing uses equal horizontal and vertical scales. The line weight and splash are illustrative.

Change **Air at entry** to 60%. The water still occupies the equivalent of 88.38 mm, but the estimated envelope is now about 221 mm. No extra water entered the river. The estimate assumes the same speed throughout the mixture.

| What you have | Choose under Calculate from | What the worksheet infers |
| --- | --- | --- |
| Flow over a level, freely ventilated brink | Flow → free brink | Release thickness and horizontal speed |
| Depth at that same kind of brink | Brink depth → flow | Discharge and speed. A depth upstream gives a different answer. |
| Speed and downward angle at release | Known launch speed | Flight to first contact, including the initial downward motion |
| Horizontal distance to first contact and launch angle | Throw → launch speed | Required launch speed. A trajectory already below the pool at that distance is impossible. |

Use discharge in cubic meters per second. Use meters for width, drop, depth and throw. Enter only the wet width perpendicular to the current. Divide an uneven lip into ribbons, each with its own discharge and width. Use one uninterrupted flight at a time. A ledge starts another flight with another launch velocity.

## How the calculations work

### From the river to the lip

The [USGS velocity-area method](https://www.usgs.gov/water-science-school/science/how-streamflow-measured) sums discharge across the river. The worksheet starts with a uniform strip and unit flow q = Q/W. The [Bureau of Reclamation](https://www.usbr.gov/tsc/techreferences/mands/wmm/chap02_12.html) describes the critical condition. The [IIT Madras end-depth notes](https://archive.nptel.ac.in/content/storage2/courses/105106114/pdfs/Unit14/14_2f.pdf) give the empirical conversion at a free edge.

- Critical depth is ∛(q²/g), with g = 9.81 m/s². For the rectangular free overfall, use 0.715 times that depth at the edge. Invert the same rule when the measured quantity is brink depth.
- Check that the approach is subcritical, the bed smooth, the slope at most 0.0025 and the sheet free of the wall and tailwater. The calculator checks the width and drop against three and 0.6 critical depths respectively. It cannot see the approach or ventilation.
- The **Horseshoe Falls** example applies that idealization to a curved crest. It assumes 90% of the [daytime treaty minimum](https://www.ijc.org/en/nbc/watershed/faq/2) crosses a [670 m crest](https://www.niagarafallstourism.com/sites/default/files/2024-06/general-_facts_and_history_2023.pdf), uses the low end of the height range in the Niagara article and assumes 14 m of water below. The result is an even-spread comparison. Other named falls supply only a single drop from the article. The remaining inputs are examples.

### From release to contact

For launch components uₓ and uᵧ, down positive, solve H = uᵧt + gt²/2 and X = uₓt. [Reclamation’s trajectory study](https://www.usbr.gov/tsc/techreferences/hydraulics_lab/pubs/PAP/PAP-0971.pdf) discusses the effects of air and breakup. The flight here assumes neither drag on the sheet nor loss of liquid or change in span. Inverting the path gives t = √(2(H − X tan θ)/g). At a fixed angle and drop, that inversion becomes sensitive to small errors as X tan θ approaches H.

Keep the equivalent liquid thickness b = q/v separate from the visible edges. The [2020](https://www.mdpi.com/2073-4441/12/6/1773) and [2021](https://www.mdpi.com/2073-4441/13/11/1593) rectangular jet experiments compared different local air fractions with gravitational thickness. The single air fraction in this worksheet is an input. Neither it nor a critical breakup distance can be recovered from a picture alone.

The **Laboratory sheet** uses the highest unit flow and issuance speed in table 1 of the 2021 paper. The researchers define issuance downstream of the crest. The example begins at that section with an assumed horizontal direction and another meter to fall. The paper supplies no validation of that hypothetical flight.

| Release check | Published | Calculated |
| --- | ---: | ---: |
| Reynolds number, ρub/μ | 94,202 | 96,000 |
| Weber number, ρu²b/σ | 2,940 | 2,959 |

The [model tests](../tests/encyclopedia-models.test.mjs) repeat this comparison for all five published flow rates, 0.024 to 0.096 m²/s. Each number agrees within 2% using rounded speeds and constant water properties. The calculation uses 1,000 kg/m³, 0.001 Pa·s and [surface tension](https://iapws.org/public/documents/CH-L9/Surf-H2O-2014.pdf) rounded to 0.073 N/m. These ratios compare inertia to viscosity and surface tension respectively. A natural fall can be well outside the range of the experiment.

### Air, energy and the pool

**One drop beside the sheet** starts an isolated drop from rest at the lip. The [Atlas terminal-speed fit](https://arxiv.org/abs/1707.05225) sets a constant quadratic drag law for a 0.5–5 mm drop. Point at the chart or use its arrow keys. Each row of **Table** compares downward speeds at the same distance fallen. The times differ. Wind, changing density, breakup and the falling air inside a curtain can change both speeds.

Gross power ρgQH counts the potential energy lost per second. An actual [hydropower installation](https://www.usbr.gov/power/edu/pamphlet.pdf) has its own head, flow and efficiency. The temperature estimate assumes every joule warms the water. The vertical momentum flux would be the mean force needed to remove that component alone. Local peak pressure depends on where and how the water turns.

The [submerged slot-jet comparison](https://www.usbr.gov/tsc/techreferences/rec/REC-ERC-80-08.pdf) substitutes a vertical coherent jet at the calculated speed and equivalent thickness. Beyond 5.2 thicknesses, the center speed decays with the inverse square root of distance. A calculation beyond 100 thicknesses carries an extrapolation warning. [Plunging-jet experiments](https://arxiv.org/abs/2411.05426) show how roughness affects entrainment. The comparison cannot predict erosion, safe depth or the load on a structure.

**Flow uncertainty** recomputes the endpoints after changing discharge alone. In depth mode the percentage applies to the inferred flow. A free brink adjusts its launch speed at each endpoint. A prescribed speed or measured throw keeps the launch fixed. These are sensitivity bounds with no assigned probability.

## Code

The [calculation](../packages/waterfall-core/src/encyclopedia/models/waterfall.ts) shares the channel, falling-water, power and pool equations with Encascada. The [worksheet](../packages/waterfall-core/src/ui/waterfall-calculator.ts) uses the same Lit elements on the Calculator page and in each article example. [Article selection](../packages/waterfall-core/src/encyclopedia/waterfall-example.ts) keeps the height source separate from the illustrative inputs.
