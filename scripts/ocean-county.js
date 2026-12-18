'use strict';

const hub = '/ocean-county/';
const checked = '2026-12-08';
const topics = [
  {
    slug: 'dog-friendly-beaches', title: 'Dog-Friendly Beaches on LBI: Rules by Town and Season', heading: 'Can I bring my dog to the beach on LBI?',
    description: 'Check seasonal dog and leash rules for six Long Beach Island towns, from Barnegat Light to Beach Haven, with links to official local rules.',
    intro: 'Beach rules vary by municipality and even by access point. Check the borough or township for the beach entrance you plan to use, then confirm posted restrictions.',
    rows: [
      ['Barnegat Light', 'Borough beaches exclude dogs April 15 through September 30. The public-place ordinance specifies a leash no longer than six feet.', 'https://ecode360.com/37577929'],
      ['Harvey Cedars', 'Dogs are prohibited on the Atlantic beach May 30 through September 15, including on leash.', 'https://ecode360.com/40156084'],
      ['Surf City', 'The borough code allows dogs on the ocean beach October 1 through April 30.', 'https://ecode360.com/36053505'],
      ['Ship Bottom', 'The borough says dogs may use the beach in the off-season on a leash. Ask the borough to confirm the seasonal cutoff for your visit.', 'https://shipbottom.org/government/public-safety/police-department/beach-regulations/'],
      ['Long Beach Township', 'The public beach restriction runs May 16 through September 30. Bayview Park has a separate year-round restriction for pet dogs.', 'https://ecode360.com/10302237'],
      ['Beach Haven', 'The public beach restriction runs May 15 through September 15. Check the borough’s rules on owner control and where dogs may exercise.', 'https://ecode360.com/8937394'],
    ],
  },
  {
    slug: 'dog-parks', title: 'Ocean County Off-Leash Dog Parks and Permits', heading: 'Which Ocean County dog parks require a permit?',
    intro: 'Ocean County requires a permit for its off-leash areas. Bring the required permit ID and a water bowl. Keep dogs leashed while entering or leaving. Check conditions before driving.',
    rows: [
      ['Freedom Fields County Park', '1160 Route 539, Little Egg Harbor. The county lists an off-leash facility at this park.', 'https://oceancountyparks.org/frmRegContentPrks?ID=a2123280-983f-4d50-83bb-e9261ff11415'],
      ['Robert J. Miller Air Park', '901 Route 530, Berkeley Township. The county lists an off-leash facility at this location.', 'https://oceancountyparks.org/frmRegContentPrks?ID=a2123280-983f-4d50-83bb-e9261ff11415'],
      ['Ocean County Park', '659 Ocean Avenue, Lakewood. The county lists an off-leash facility at this park.', 'https://oceancountyparks.org/frmRegContentPrks?ID=a2123280-983f-4d50-83bb-e9261ff11415'],
      ['Permit and entry rules', 'Check current registration, vaccination, licensing and age requirements before taking your dog into a county off-leash area. Ask the park whether the enclosure is suitable for your dog.', 'https://oceancountyparks.org/frmRegContentPrks?ID=d7de9345-1aee-4b6c-b64e-618683982ef8'],
    ],
  },
  {
    slug: 'animal-shelters', title: 'Ocean County Pet Adoption, Shelters and Stray Animal Contacts', heading: 'Where can I adopt or reclaim a pet in Ocean County?',
    intro: 'Start with the county’s two animal facilities for adoption. For a stray, contact the municipality where you found the animal so its animal-control team can direct you.',
    rows: [
      ['Southern Ocean County Animal Facility', '360 Haywood Road, Manahawkin. Call 609-978-0127 to ask about adoption, appointments, or reclaiming a pet.', 'https://oceancountyhealth.gov/services/animal-shelters-adoptions-and-pets/'],
      ['Northern Ocean County Animal Facility', '615 Freemont Avenue, Jackson. Call 732-657-8086 to confirm availability and the county’s adoption process.', 'https://oceancountyhealth.gov/services/animal-shelters-adoptions-and-pets/'],
      ['Stafford Township', 'The township directs owners to the Southern Ocean facility for animals impounded by its animal control service. Call the shelter to arrange reclaim.', 'https://www.staffordnj.gov/669/Manahawkin-Animal-Facility'],
    ],
  },
];

function buildOceanCounty({ page, write, esc, link, finder }) {
  const related = topics.map(t => '<li>' + link(hub + t.slug + '/', t.title) + '</li>').join('');
  const nav = '<ul class="geo-inline-list">' + related + '</ul>';
  const crumbs = [['Home', '/'], ['New Jersey', '/states/new-jersey/'], ['Ocean County & LBI', hub]];
  const corrections = '<p>' + link('mailto:help@elitemediagroup.io?subject=Ocean%20County%20pet%20guide%20update', 'Suggest an update or local resource') + '</p>';
  const body = '<section class="geo-hero"><div class="container"><h1>Ocean County &amp; LBI Pet Guide</h1><p class="geo-lede">Find local care by ZIP and check official rules for dog-friendly beaches, off-leash parks and animal shelters.</p></div></section><div class="container">' + finder('veterinarian', 'Find local pet services', '08050') + '<section class="geo-section"><h2>Plan your next stop</h2>' + nav + corrections + '</section></div>';
  write(hub, page(hub, 'Ocean County & LBI Pet Guide | Vets, Parks, Beaches & Shelters', 'Find pet services by ZIP in Ocean County, NJ, with LBI beach rules, county dog park permits and official shelter contacts.', body, crumbs));
  for (const t of topics) {
    const route = hub + t.slug + '/';
    const rows = t.rows.map(([name, answer, url]) => '<li><h3>' + esc(name) + '</h3><p>' + esc(answer) + '</p>' + link(url, 'Official source for ' + name) + '</li>').join('');
    const tripPrep = t.slug === 'dog-friendly-beaches' ? '<p>Traveling with your dog? Use the free ' +
      link('/pet-emergency-planner/', 'pet emergency planner') + ' to keep your vet and emergency contacts together.</p>' : '';
    const content = '<section class="geo-hero"><div class="container"><h1>' + esc(t.title) + '</h1><p class="geo-lede">' + esc(t.intro) + '</p></div></section><div class="container"><section class="geo-section"><h2>' + esc(t.heading) + '</h2><ul class="geo-resources">' + rows + '</ul><p>Sources reviewed December 8, 2026.</p>' + corrections + tripPrep + '</section><section class="geo-section"><h2>More Ocean County pet resources</h2>' + nav + '</section></div>';
    write(route, page(route, t.title + ' | PetsInMyCity', t.description || t.intro, content, [...crumbs, [t.title, route]], [{ '@type': 'Article', headline: t.title, dateModified: checked, author: { '@id': 'https://petsinmycity.com/#publisher' } }]));
  }
  return [hub, ...topics.map(t => hub + t.slug + '/')];
}
module.exports = { buildOceanCounty };
