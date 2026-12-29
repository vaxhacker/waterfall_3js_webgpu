import type { Source } from '@waterfallsim/studio/encyclopedia/entry'

export const studies = {
  drops: { title: 'A phenomenological relationship between vertical air motion and disdrometer derived A-b coefficients (prints the Atlas 1973 fit)', publisher: 'arXiv', url: 'https://arxiv.org/abs/1707.05225' },
  stream: { title: 'How streamflow is measured', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/water-science-school/science/how-streamflow-measured' },
  endDepth: { title: 'Hydraulics: end depth in a free overfall', publisher: 'NPTEL, Indian Institute of Technology Madras', url: 'https://archive.nptel.ac.in/content/storage2/courses/105106114/pdfs/Unit14/14_2f.pdf' },
  jets: { title: 'Impinging jets, REC-ERC-80-8', publisher: 'United States Bureau of Reclamation', url: 'https://www.usbr.gov/tsc/techreferences/rec/REC-ERC-80-08.pdf' },
  bubbles: { title: 'P. D. Cummings and H. Chanson, An experimental study of individual air bubble entrainment at a planar plunging jet (1999)', publisher: 'Chemical Engineering Research and Design, copy at the University of Queensland', url: 'https://staff.civil.uq.edu.au/h.chanson/reprints/ichem99.pdf' },
  roughness: { title: 'Air entrainment by turbulent plunging jets: effect of jet roughness revisited (2024)', publisher: 'Université Grenoble Alpes, on arXiv', url: 'https://arxiv.org/pdf/2411.05426' },
  power: { title: 'Hydroelectric power', publisher: 'United States Bureau of Reclamation', url: 'https://www.usbr.gov/power/edu/pamphlet.pdf' },
  nappe: { title: 'Air–Water Properties in Rectangular Free-Falling Jets (2021)', publisher: 'Water, MDPI', url: 'https://www.mdpi.com/2073-4441/13/11/1593' },
  air: { title: 'Experimental characterization of air entrainment in rectangular free falling jets (2020)', publisher: 'Water, MDPI', url: 'https://www.mdpi.com/2073-4441/12/6/1773' },
  film: { title: 'N. Savva and J. W. M. Bush, Viscous sheet retraction (2009)', publisher: 'Journal of Fluid Mechanics, copy at MIT', url: 'https://thales.mit.edu/bush/wp-content/uploads/2012/09/savva_JFM1.pdf' },
  critical: { title: 'Water Measurement Manual, chapter 2, §12. Froude number and critical flow', publisher: 'US Bureau of Reclamation', url: 'https://www.usbr.gov/tsc/techreferences/mands/wmm/chap02_12.html' },
  crossing: { title: 'Discharge measurements at gaging stations, Techniques and Methods 3–A8', publisher: 'US Geological Survey', url: 'https://pubs.usgs.gov/tm/tm3-a8/tm3a8.pdf' },
  storage: { title: 'Reservoir modeling concepts and equations', publisher: 'US Army Corps of Engineers', url: 'https://www.hec.usace.army.mil/confluence/hmsdocs/hmstrm/reservoir-modeling/reservoir-modeling-concepts-and-equations' },
  travel: { title: 'Prediction of traveltime and longitudinal dispersion in rivers and streams', publisher: 'US Geological Survey', url: 'https://water.usgs.gov/osw/pubs/disp/dispersion.html' },
  flight: { title: 'Free jet trajectories, PAP-0971', publisher: 'US Bureau of Reclamation', url: 'https://www.usbr.gov/tsc/techreferences/hydraulics_lab/pubs/PAP/PAP-0971.pdf' },
  waves: { title: 'Surface waves, part 1', publisher: 'University of Hawaiʻi at Mānoa', url: 'https://uhslc.soest.hawaii.edu/ocn620/notes/surface-waves-1.html' },
  jump: { title: 'Stream hydraulics, chapter 6. Hydraulic jumps', publisher: 'US Department of Agriculture, hosted by Northern Arizona University', url: 'https://sce.nau.edu/capstone/projects/CENE/2014/OakCreekRestoration/files/Chapter-06.pdf' },
  impact: { title: 'Momentum flux and the force of a jet, ME 320 lecture 15', publisher: 'Penn State', url: 'https://www.me.psu.edu/cimbala/me320web_Fall_2012/Lectures/NON_Annotated_Tablet_PC_Notes/ME320_Lecture_15.pdf' },
  interfaces: { title: 'Interfacial phenomena, lecture notes', publisher: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/18-357-interfacial-phenomena-fall-2010/04759cfc15c79928ca9f72a18b3864dd_MIT18_357F10_lec_all.pdf' },
} satisfies Record<string, Source>
