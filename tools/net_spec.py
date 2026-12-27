"""The official station list of every path and the OpenStreetMap route relations that carry its two tracks.
Opening state: 26 December 2026. Closed (Ten Mile Junction) and unopened stations are left out."""
import re
def slug(n): return re.sub(r'[^a-z0-9]+','-',n.lower().replace("'",'').replace('’','')).strip('-')
def L(pre,s,skip=()):
    o=[];
    for it in s.split(';'):
        c,n=it.strip().split(' ',1); o.append((pre+c,n.strip()))
    return o
NS=L('NS','1 Jurong East;2 Bukit Batok;3 Bukit Gombak;4 Choa Chu Kang;5 Yew Tee;7 Kranji;8 Marsiling;9 Woodlands;10 Admiralty;11 Sembawang;12 Canberra;13 Yishun;14 Khatib;15 Yio Chu Kang;16 Ang Mo Kio;17 Bishan;18 Braddell;19 Toa Payoh;20 Novena;21 Newton;22 Orchard;23 Somerset;24 Dhoby Ghaut;25 City Hall;26 Raffles Place;27 Marina Bay;28 Marina South Pier')
EW=L('EW','1 Pasir Ris;2 Tampines;3 Simei;4 Tanah Merah;5 Bedok;6 Kembangan;7 Eunos;8 Paya Lebar;9 Aljunied;10 Kallang;11 Lavender;12 Bugis;13 City Hall;14 Raffles Place;15 Tanjong Pagar;16 Outram Park;17 Tiong Bahru;18 Redhill;19 Queenstown;20 Commonwealth;21 Buona Vista;22 Dover;23 Clementi;24 Jurong East;25 Chinese Garden;26 Lakeside;27 Boon Lay;28 Pioneer;29 Joo Koon;30 Gul Circle;31 Tuas Crescent;32 Tuas West Road;33 Tuas Link')
CG=[('EW4','Tanah Merah')]+L('CG','1 Expo;2 Changi Airport')
NE=L('NE','1 HarbourFront;3 Outram Park;4 Chinatown;5 Clarke Quay;6 Dhoby Ghaut;7 Little India;8 Farrer Park;9 Boon Keng;10 Potong Pasir;11 Woodleigh;12 Serangoon;13 Kovan;14 Hougang;15 Buangkok;16 Sengkang;17 Punggol;18 Punggol Coast')
CC=L('CC','4 Promenade;5 Nicoll Highway;6 Stadium;7 Mountbatten;8 Dakota;9 Paya Lebar;10 MacPherson;11 Tai Seng;12 Bartley;13 Serangoon;14 Lorong Chuan;15 Bishan;16 Marymount;17 Caldecott;19 Botanic Gardens;20 Farrer Road;21 Holland Village;22 Buona Vista;23 one-north;24 Kent Ridge;25 Haw Par Villa;26 Pasir Panjang;27 Labrador Park;28 Telok Blangah;29 HarbourFront;30 Keppel;31 Cantonment;32 Prince Edward Road;33 Marina Bay;34 Bayfront')
CE=L('CC','1 Dhoby Ghaut;2 Bras Basah;3 Esplanade;4 Promenade')
DT=L('DT','1 Bukit Panjang;2 Cashew;3 Hillview;4 Hume;5 Beauty World;6 King Albert Park;7 Sixth Avenue;8 Tan Kah Kee;9 Botanic Gardens;10 Stevens;11 Newton;12 Little India;13 Rochor;14 Bugis;15 Promenade;16 Bayfront;17 Downtown;18 Telok Ayer;19 Chinatown;20 Fort Canning;21 Bencoolen;22 Jalan Besar;23 Bendemeer;24 Geylang Bahru;25 Mattar;26 MacPherson;27 Ubi;28 Kaki Bukit;29 Bedok North;30 Bedok Reservoir;31 Tampines West;32 Tampines;33 Tampines East;34 Upper Changi;35 Expo;36 Xilin;37 Sungei Bedok')
TE=L('TE','1 Woodlands North;2 Woodlands;3 Woodlands South;4 Springleaf;5 Lentor;6 Mayflower;7 Bright Hill;8 Upper Thomson;9 Caldecott;11 Stevens;12 Napier;13 Orchard Boulevard;14 Orchard;15 Great World;16 Havelock;17 Outram Park;18 Maxwell;19 Shenton Way;20 Marina Bay;22 Gardens by the Bay;23 Tanjong Rhu;24 Katong Park;25 Tanjong Katong;26 Marine Parade;27 Marine Terrace;28 Siglap;29 Bayshore;30 Bedok South;31 Sungei Bedok')
BP=L('BP','1 Choa Chu Kang;2 South View;3 Keat Hong;4 Teck Whye;5 Phoenix;6 Bukit Panjang')
BPL=L('BP','6 Bukit Panjang;7 Petir;8 Pending;9 Bangkit;10 Fajar;11 Segar;12 Jelapang;13 Senja')
SE=[('STC','Sengkang')]+L('SE','1 Compassvale;2 Rumbia;3 Bakau;4 Kangkar;5 Ranggung')
SW=[('STC','Sengkang')]+L('SW','1 Cheng Lim;2 Farmway;3 Kupang;4 Thanggam;5 Fernvale;6 Layar;7 Tongkang;8 Renjong')
PE=[('PTC','Punggol')]+L('PE','1 Cove;2 Meridian;3 Coral Edge;4 Riviera;5 Kadaloor;6 Oasis;7 Damai')
PW=[('PTC','Punggol')]+L('PW','1 Sam Kee;2 Teck Lee;3 Punggol Point;4 Samudera;5 Nibong;6 Sumang;7 Soo Teck')
# path id, line, stations, loop, (relation in station order, relation against it), platform length
PATHS=[
 ('NS','NS',NS,False,(2312797,445768),138),('EW','EW',EW,False,(2312796,445764),138),('CG','EW',CG,False,(7981690,7981691),138),
 ('NE','NE',NE,False,(2293545,7981648),138),('CC','CC',CC,True,(2076291,7981668),71),('CE','CC',CE,False,(7981669,7981667),71),
 ('DT','DT',DT,False,(2313458,7981642),71),('TE','TE',TE,False,(2383439,9627856),94),
 ('BP','BP',BP,False,(1159434,1159434),26),('BPL','BP',BPL,True,(9664084,1159434),26),
 ('SE','SK',SE,True,(2312985,9663107),26),('SW','SK',SW,True,(9663108,1146941),26),
 ('PE','PG',PE,True,(9663919,1146942),26),('PW','PG',PW,True,(9663920,2312984),26)]
LINES={'NS':('North South Line','#D42E12'),'EW':('East West Line','#009645'),'NE':('North East Line','#9900AA'),'CC':('Circle Line','#FA9E0D'),
 'DT':('Downtown Line','#005EC4'),'TE':('Thomson-East Coast Line','#9D5B25'),'BP':('Bukit Panjang LRT','#748477'),'SK':('Sengkang LRT','#748477'),'PG':('Punggol LRT','#748477')}
# running length in service, km, both directions counted once (LTA / Wikipedia); used by check_network.py only
