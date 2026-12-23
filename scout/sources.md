# Sources

The one place to edit where the news comes from. The morning run reads this file. Edit it by hand whenever you want.

- One `## Heading` per category. The heading must match the label in `categories.json`.
- One source per line: `1. Name: address`. The address is an RSS or Atom feed (a list of new articles made for programs).
- If a site has no feed, give the page that lists its news and add `(front page)` at the end.
- A site in the Blacklist section at the bottom is never used.
- To check the lists: `python3 scout/check_sources.py`, or run "Check sources" in GitHub Actions.

## General
1. BBC News: https://feeds.bbci.co.uk/news/world/rss.xml
2. Euronews: https://www.euronews.com/rss?format=mrss&level=theme&name=news
3. Al Jazeera: https://www.aljazeera.com/xml/rss/all.xml
4. DW: https://rss.dw.com/rdf/rss-en-world
5. The Guardian: https://www.theguardian.com/world/rss

## Bulgaria
1. BNR Radio Bulgaria: https://bnrnews.bg/api/rss/en
2. The Sofia Globe: https://feeds.feedburner.com/TheSofiaGlobe

## Bulgaria (Bulgarian)
1. Mediapool: https://www.mediapool.bg/rss/
2. Dnevnik: https://www.dnevnik.bg/rss/
3. 24 Chasa: https://www.24chasa.bg/rss
4. OffNews: https://offnews.bg/rss/all
5. Bloomberg TV Bulgaria: https://www.bloombergtv.bg (front page)

## Politics
1. Politico Europe: https://www.politico.eu/feed/
2. BBC Politics: https://feeds.bbci.co.uk/news/politics/rss.xml
3. Euractiv: https://www.euractiv.com/feed/
4. The Hill: https://thehill.com/homenews/feed/
5. The New York Times Politics: https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml

## Business
1. BBC Business: https://feeds.bbci.co.uk/news/business/rss.xml
2. The Guardian Business: https://www.theguardian.com/uk/business/rss
3. CNBC: https://www.cnbc.com/id/10001147/device/rss/rss.html
4. DW Business: https://rss.dw.com/rdf/rss-en-bus
5. MarketWatch: https://feeds.marketwatch.com/marketwatch/topstories/

## AI
1. TechCrunch AI: https://techcrunch.com/category/artificial-intelligence/feed/
2. The Verge AI: https://www.theverge.com/rss/ai-artificial-intelligence/index.xml
3. Ars Technica AI: https://arstechnica.com/ai/feed/
4. The Decoder: https://the-decoder.com/feed/
5. MIT Technology Review AI: https://www.technologyreview.com/topic/artificial-intelligence/feed

## Technology
1. The Register: https://www.theregister.com/headlines.atom
2. Ars Technica: https://feeds.arstechnica.com/arstechnica/index
3. TechCrunch: https://techcrunch.com/feed/
4. Computerworld: https://www.computerworld.com/feed/
5. The Verge: https://www.theverge.com/rss/index.xml

## Aviation
1. Aviation Week: https://aviationweek.com (front page)
2. The Aviationist: https://theaviationist.com/feed/
3. Simple Flying: https://simpleflying.com/feed/
4. AeroTime: https://www.aerotime.aero/feed

## Defence
1. Army Recognition: https://www.armyrecognition.com (front page)
2. Breaking Defense: https://breakingdefense.com/feed/
3. Defense News: https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml
4. Defense One: https://www.defenseone.com/rss/all/
5. Janes: https://www.janes.com/osint-insights/defence-news (front page)

## Maritime
1. gCaptain: https://gcaptain.com/feed/
2. The Maritime Executive: https://maritime-executive.com/articles.rss
3. Splash247: https://splash247.com/feed/
4. MarineLink: https://www.marinelink.com/news/rss
5. Naval News: https://www.navalnews.com/feed/

## Space
1. SpaceNews: https://spacenews.com/feed/
2. Space.com: https://www.space.com/feeds.xml
3. NASA: https://www.nasa.gov/news-release/feed/
4. Spaceflight Now: https://spaceflightnow.com/feed/

## Cars
1. Autocar: https://www.autocar.co.uk/rss
2. Carscoops: https://www.carscoops.com/feed/
3. Car and Driver: https://www.caranddriver.com/rss/all.xml/
4. Electrek: https://electrek.co/feed/

## Sports
1. BBC Sport: https://feeds.bbci.co.uk/sport/rss.xml
2. The Guardian Sport: https://www.theguardian.com/uk/sport/rss
3. ESPN: https://www.espn.com/espn/rss/news
4. Sky Sports: https://www.skysports.com/rss/12040

## Cinema
1. Variety Film: https://variety.com/v/film/feed/
2. Deadline Film: https://deadline.com/v/film/feed/
3. The Hollywood Reporter: https://www.hollywoodreporter.com/c/movies/feed/
4. IndieWire: https://www.indiewire.com/feed/
5. The Guardian Film: https://www.theguardian.com/film/rss

## Pop
1. Billboard: https://www.billboard.com/feed/
2. Rolling Stone: https://www.rollingstone.com/music/feed/
3. NME: https://www.nme.com/news/music/feed
4. Variety Music: https://variety.com/v/music/feed/
5. Pitchfork: https://pitchfork.com/feed/feed-news/rss

## Gaming
1. Eurogamer: https://www.eurogamer.net/feed
2. PC Gamer: https://www.pcgamer.com/rss/
3. Polygon: https://www.polygon.com/rss/index.xml
4. GamesIndustry.biz: https://www.gamesindustry.biz/feed
5. IGN: https://feeds.feedburner.com/ign/news

## Biology
1. Phys.org Biology: https://phys.org/rss-feed/biology-news/
2. ScienceDaily Biology: https://www.sciencedaily.com/rss/plants_animals/biology.xml
3. Nature: https://www.nature.com/subjects/biological-sciences.rss
4. Science News: https://www.sciencenews.org/topic/life/feed
5. Quanta Magazine: https://www.quantamagazine.org/biology/feed/

## Chemistry
1. Phys.org Chemistry: https://phys.org/rss-feed/chemistry-news/
2. ScienceDaily Chemistry: https://www.sciencedaily.com/rss/matter_energy/chemistry.xml
3. C&EN: https://cen.acs.org/feeds/rss/latestnews.xml
4. Nature Chemistry: https://www.nature.com/nchem.rss

## Health
1. BBC Health: https://feeds.bbci.co.uk/news/health/rss.xml
2. STAT: https://www.statnews.com/feed/
3. The Guardian Health: https://www.theguardian.com/society/health/rss
4. Medical Xpress: https://medicalxpress.com/rss-feed/
5. WHO: https://www.who.int/rss-feeds/news-english.xml

## Climate
1. Carbon Brief: https://www.carbonbrief.org/feed/
2. Inside Climate News: https://insideclimatenews.org/feed/
3. The Guardian Climate: https://www.theguardian.com/environment/climate-crisis/rss
4. BBC Science and Environment: https://feeds.bbci.co.uk/news/science_and_environment/rss.xml
5. Grist: https://grist.org/feed/

## Animals
1. The Guardian Animals: https://www.theguardian.com/world/animals/rss
2. Phys.org Plants and Animals: https://phys.org/rss-feed/biology-news/animals/
3. ScienceDaily Animals: https://www.sciencedaily.com/rss/plants_animals/animals.xml
4. Live Science: https://www.livescience.com/feeds/tag/animals
5. Mongabay: https://news.mongabay.com/feed/

## Blacklist
Do not use these sites. They need a subscription or refuse automated visitors, so they cannot be read (checked on 2026-12-21 from GitHub's servers). If a story is only available on one of them, skip it. Move a site back into a category list if it becomes readable. `python3 scout/check_sources.py` tests the lists above.

- Flight Global: https://www.flightglobal.com (paywall, blocked from GitHub's servers)
- HeliHub: https://www.helihub.com (blocks automated access)
- Reuters: https://www.reuters.com (paywall, blocks automated access)
- AP News: https://apnews.com (blocks automated access)
- Bloomberg: https://www.bloomberg.com (paywall, blocks automated access)
- BTA (Bulgarian News Agency): https://www.bta.bg/en (blocks automated access)
- Kapital (Capital): https://www.capital.bg (blocks automated access)
