// 배경지식 한 스푼 아카이브 빌드 스크립트.
// 네이버 RSS에서 지식한스푼 카테고리 글을 모두 가져와 실제 게시 순서로 Day 번호를 매기고,
// 릴스용 내레이션 원고(또는 초안의 한 줄 정리)를 재구성해 목록 페이지 1개 + 상세 페이지 N개를
// 정적 HTML로 생성한다. 방문자 브라우저가 나중에 JS로 그리는 방식이 아니라, 빌드 시점에
// 실제 텍스트를 HTML에 박아 넣어 크롤러가 그대로 읽을 수 있게 한다.
const fs = require('fs');
const path = require('path');

const SITE_ROOT = path.join(__dirname, '..');
const NARRATIONS_DIR = 'D:\\우리학원AI\\도구\\tts\\narrations';
const DRAFTS_ROOT = 'D:\\우리학원AI';
const DRAFTS_SUB = 'D:\\우리학원AI\\블로그초안';
const OUT_DIR = path.join(SITE_ROOT, 'archive');

// 대표성휴리스틱결합오류: 아직 릴스 내레이션이 없어 원고의 한 줄 정리만 쓰면 다른 회차보다
// 눈에 띄게 짧아짐. 원고의 hook/concepts 절을 바탕으로 같은 톤으로 다시 써서 보강.
const SUMMARY_OVERRIDES = {
  '리미널리티와코뮤니타스': "오늘은 '리미널리티와 코뮤니타스'를 알아볼게요. 결혼식 날의 신랑 신부처럼, 이전 지위는 벗었지만 새 지위는 아직 얻지 못한 문지방 위의 상태를 리미널리티라고 해요. 반 게넵은 통과의례를 분리, 전이, 재통합의 세 단계로 봤고, 빅터 터너는 그중 전이 단계에 이 이름을 붙였어요. 이 상태에서는 평소의 위계가 무력해지고 사람들이 동등하게 강한 유대를 맺는데, 터너는 이것을 코뮤니타스라고 불렀어요. 평소의 질서인 '구조'가 잠시 사라진 틈에서 생기는 '반구조'의 산물이에요.",
  '어포던스': "오늘은 '어포던스'를 알아볼게요. 사물의 생김새 자체가 특정 행위를 할 수 있다는 가능성을 알려주는 것을 말해요. 생태심리학자 제임스 깁슨이 제안했고, 인지과학자 도널드 노먼이 제품 디자인으로 가져왔어요. 당기고 싶게 생긴 문을 밀어야 하는 노먼의 문처럼, 지각된 가능성과 실제 기능이 어긋나면 혼란이 생겨요. 이럴 때는 화살표나 문구 같은 시그니파이어로 보완해요. 조작 동작과 결과가 직관에 맞게 대응하도록 설계하는 자연스러운 매핑도 함께 기억해 두세요.",
  '외계행성탐색법_식현상과시선속도법': "오늘은 '외계 행성 탐색법'을 알아볼게요. 행성은 스스로 빛을 내지 않아서, 천문학자들은 행성이 별에 남기는 간접 신호를 측정해요. 식 현상은 행성이 별 앞을 지나며 밝기가 살짝 떨어지는 것을 이용해 주로 크기와 공전 주기를 알아내요. 시선속도법은 별이 행성에 끌려 흔들릴 때 생기는 도플러 효과로 주로 질량을 추정해요. 두 방법을 함께 쓰면 밀도를 계산해서 암석형인지 가스형인지까지 추론할 수 있어요.",
  '사회자본론': "오늘은 '사회자본론'을 알아볼게요. 소득이 같은 두 동네라도 이웃끼리 믿고 돕는 곳과 옆집에 누가 사는지 모르는 곳은 위기 대응력과 삶의 만족도가 달라요. 신뢰, 호혜성의 규범, 관계망처럼 눈에 보이지 않는 자원을 사회자본이라고 해요. 동질적인 집단 안의 강한 유대인 결속형은 정서적 지지와 즉각적인 도움을 주고, 서로 다른 집단을 잇는 교량형은 새 정보와 기회를 넓혀줘요. 다만 부르디외의 관점에서는 상류층의 인맥이 세습되며 불평등을 재생산하기도 해서, 양면성을 함께 봐야 해요.",
  '증여론': "오늘은 마르셀 모스의 '증여론'을 알아볼게요. 남태평양 트로브리안드 제도의 '쿨라' 교환에서는 선물이 자발적인 것처럼 건네지지만, 정해진 방향과 시간 안에 반드시 답례되어야 해요. 모스는 주어야 할 의무, 받아야 할 의무, 답례해야 할 의무가 맞물려서 선물에 사회적 강제력이 생긴다고 봤어요. 그래서 증여를 경제 행위 하나가 아니라 종교·법·도덕·위신이 함께 얽힌 '총체적 사회적 사실'이라고 불렀어요. 순수한 선물이라는 우리의 상식을 되묻게 하는 이론이에요.",
  '대표성휴리스틱결합오류': "오늘은 '대표성 휴리스틱과 결합 오류'를 알아볼게요. '린다는 31세이고 독신이며 사회 정의에 관심이 많다'는 설명을 들으면, 사람들은 린다가 그냥 은행원이기보다 '은행원이면서 페미니스트'일 가능성이 더 높다고 답해요. 그런데 이건 명백한 오류예요. 은행원이면서 페미니스트인 사람은 은행원 전체의 일부일 뿐이라, 그 확률이 은행원일 확률을 넘어설 수 없거든요. 심리학자 카너먼과 트버스키는 이야기가 구체적이고 그럴듯하게 느껴질수록, 사람들이 실제 확률 법칙을 무시하고 판단한다는 걸 밝혀냈어요. 이야기가 정교해질수록 설득력은 커지지만, 그게 확률적으로 맞다는 뜻은 아니라는 거예요.",
  // 2026-09-24: 이중코딩부터 공개키암호까지 4개 회차는 릴스 내레이션이 아직 없어 findDraftSummary()의
  // 한 줄 인용문만 쓰이면서 다른 회차보다 눈에 띄게 짧았음(길이 44~55자 vs 다른 회차 160~325자).
  // 원장님 지적으로 각 초안의 hook/concepts 절을 바탕으로 같은 톤의 여러 문장 요약으로 보강.
  '이중코딩': "오늘은 '이중코딩'을 알아볼게요. 1972년, '형태는 기능을 따른다'는 원칙대로 지어진 아파트 단지가 입주민에게 외면받다 결국 철거됐어요. 건축이론가 찰스 젠크스는 이 사건을 계기로 포스트모던 건축을 제안하는데, 핵심이 바로 이중코딩이에요. 건축 전문가에게는 정교한 역사적 인용으로, 일반 대중에게는 친숙한 장식으로 동시에 읽히도록 설계하는 방식이에요. 전문성과 대중성이라는 상반된 두 가치를, 절충하지 않고 각자의 독립성을 유지한 채 하나의 건물 안에 공존시키는 게 핵심이에요.",
  '형태추종기능': "오늘은 '형태추종기능'을 알아볼게요. 19세기 말 철골구조 기술로 고층 건물이 가능해지자, 건축가 루이스 설리번은 '형태는 언제나 기능을 따른다'는 원칙을 제시했어요. 독수리의 날개가 나는 기능에 맞춰 그 모양이 되었듯, 건물의 형태도 목적에서 자연스럽게 도출돼야 하고 장식은 군더더기라는 거예요. 이 원칙은 바우하우스를 거쳐 미스 반 데어 로에의 '적을수록 풍부하다'로 극단화됐지만, 훗날 로버트 벤추리가 '적을수록 지루하다'며 장식의 복원을 주장하면서 포스트모더니즘으로 이어졌어요.",
  '그라이스협력원칙': "오늘은 '그라이스의 협력원칙과 대화 함축'을 알아볼게요. '저녁 뭐 먹을까'라는 질문에 '아까 점심을 늦게 먹었어'라고 답하면, 말하지 않았는데도 '가볍게 먹자'는 뜻이 정확히 전달돼요. 언어철학자 그라이스는 대화 참여자들이 목적에 협력한다는 '협력의 원리'를 전제로, 양·질·관련성·태도라는 네 가지 격률을 제시했어요. 격률을 표면적으로 어기는 것처럼 보여도, 청자는 화자가 여전히 협력하고 있다고 믿고 그 이유를 추론해 새로운 의미, 즉 대화 함축을 읽어내요.",
  '공개키암호': "오늘은 '공개키 암호(RSA)'를 알아볼게요. 인터넷에서 한 번도 만난 적 없는 서버와 비밀 정보를 주고받을 수 있는 건, 열쇠를 아예 공개해버리는 역설적인 발상 덕분이에요. 전통적인 대칭키 암호는 열쇠를 안전하게 나눠 갖는 과정 자체가 도청될 수 있다는 '키 배송 문제'를 안고 있었는데, 리베스트·샤미르·애들먼은 암호화용 공개키와 복호화용 개인키를 분리해 이 문제를 풀었어요. 두 개의 큰 소수를 곱하기는 쉽지만 그 곱을 다시 소인수로 분해하기는 어렵다는 수학적 비대칭성이, 이 암호의 안전성을 만들어요.",
  // 2026-09-29: 쇤베르크12음기법~클론선택설 3개 회차도 릴스 내레이션이 없어 findDraftSummary()의
  // 한 줄 인용문만 쓰이면서 다른 회차보다 짧아졌음(50~57자). 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '쇤베르크12음기법': "오늘은 '쇤베르크의 12음 기법'을 알아볼게요. 19세기 말 서양음악을 지탱해온 조성 체계가 한계에 다다르자, 쇤베르크는 조성 중심을 아예 포기하는 무조음악을 시도했어요. 그런데 중심음이 사라지자 음악은 산만하게 들리기 쉬웠고, 그는 12개의 반음을 한 번씩만 쓰도록 정한 순서표인 음렬을 만들어 곡 전체를 구성하는 새 규칙 체계를 세워요. 원형·역행·전위·역행전위라는 네 가지 변형만으로 선율과 화성을 짜는 이 기법은, 자유로워 보이는 파괴가 실은 더 엄격한 질서로 대체된 것임을 보여줘요.",
  '아비투스': "오늘은 '아비투스'를 알아볼게요. 미술관에서 같은 그림을 보고도 누군가는 느낌만 말하고 누군가는 화풍과 맥락을 짚어내는데, 사회학자 부르디외는 이 차이가 개인 취향이 아니라 계급이 새긴 것이라고 봤어요. 특정 가정환경과 교육 속에서 무의식적으로 체화된 성향 체계가 아비투스이고, 사회는 경제자본뿐 아니라 문화자본·사회자본이 함께 작동하는 여러 '장'으로 이루어져요. 상류층은 특정 취향을 '고급'으로 규정해 스스로를 구별지으며, 피지배계급은 강요 없이도 그 기준을 우월한 것으로 받아들이는 상징폭력까지 일어나요.",
  '클론선택설': "오늘은 '클론선택설'을 알아볼게요. 예전에는 항원이 틀처럼 작용해 항체가 그 모양에 맞춰진다는 '지시설'을 믿었지만, 한 번도 겪어본 적 없는 물질에도 항체가 만들어지는 현상은 설명하지 못했어요. 면역학자 버넷은 다윈의 자연선택을 빌려와, 몸이 항원을 만나기 전부터 이미 수백만 가지 모양의 수용체를 가진 림프구를 무작위로 만들어두고, 항원과 우연히 맞는 것만 선택되어 증식한다고 설명해요. 이 원리에서 일부는 기억세포로 남아 백신의 원리가 되고, 자기 몸에 반응하는 위험한 클론은 미리 제거되는 자기 관용도 함께 작동해요.",
  // 2026-09-30: 라반동작분석도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이면서
  // 다른 회차보다 짧았음(67자). 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '라반동작분석': "오늘은 '라반 동작 분석'을 알아볼게요. 음악은 오선지에 남아 그대로 재현되지만, 무용은 오랫동안 '악보 없는 예술'이라 무대를 내려오는 순간 사라져버렸어요. 무용이론가 루돌프 폰 라반은 몸짓을 음악처럼 기록할 수 있는 기호 체계를 고민했고, 몸·에너지·형태·공간 네 요소로 움직임을 분해해 '라바노테이션'이라는 무보로 남기는 라반 동작 분석을 만들었어요. 다만 이 체계가 움직임의 구조는 보존해도, 그 순간의 고유한 표현성과 생동감까지 완전히 담아내지는 못한다는 근본적 딜레마도 함께 지적돼요.",
  // 2026-10-05: 미메시스도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '미메시스': "오늘은 '미메시스'를 알아볼게요. 플라톤은 화가가 그린 침대를 이데아를 베낀 현실을 다시 베낀 '그림자의 그림자'라 부르며 예술을 진리에서 멀어진 흉내내기로 깎아내렸어요. 반면 제자 아리스토텔레스는 예술의 모방이야말로 인간의 본성이며, 실제로 일어난 사실이 아니라 일어날 법한 보편적 진실을 다룬다는 점에서 오히려 역사보다 더 철학적이라고 반박했어요. 비극을 보며 연민과 공포를 느끼고 해소하는 카타르시스를 예술의 기능으로 제시했고, 이후 사진과 영화의 등장으로 재현 개념이 흔들리면서 보드리야르는 원본 없이 이미지가 이미지를 복제하는 '시뮬라크르' 단계까지 논의를 확장했어요.",
  // 2026-10-07: 자유의지와결정론도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '자유의지와결정론': "오늘은 '자유의지와 결정론'을 알아볼게요. 수학자 라플라스는 우주의 모든 입자 정보를 아는 존재라면 미래까지 정확히 계산할 수 있다고 상상했는데, 이게 참이라면 내 선택도 이미 정해진 결과일 뿐이라는 거예요. 신경과학자 벤저민 리벳의 실험에서는 뇌의 준비전위가 의식적 결심보다 약 0.3초 먼저 나타나, 결심이 행동의 원인이 아니라 뒤늦게 따라붙는 착각일 수 있다는 해석을 낳았어요. 강한 결정론은 여기서 자유의지를 환상으로 보지만, 철학자 해리 프랑크푸르트의 양립가능론은 자유의 핵심이 인과 사슬에서 벗어나는 데 있는 게 아니라 자신의 욕구를 스스로 성찰하고 승인하는 능력에 있다고 봐요.",
  // 2026-10-09: 지진파와지구내부구조도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '지진파와지구내부구조': "오늘은 '지진파와 지구 내부 구조'를 알아볼게요. 인류가 파 본 가장 깊은 구멍은 약 12km인데 지구 반지름은 약 6,400km라서, 직접 들여다본 적 없는 땅속을 지진파 분석으로 알아냈어요. 고체·액체·기체를 모두 통과하는 P파와 고체만 통과하는 S파는 지각과 맨틀, 외핵, 내핵 사이의 불연속면을 지날 때 속도가 꺾이거나 굴절돼요. 전 세계 관측소 자료를 모아보니 진앙에서 103도 이상 떨어진 곳에서는 S파가 전혀 관측되지 않는 그림자대가 나타났는데, 액체를 통과 못 하는 S파의 이 부재가 오히려 지구 외핵이 액체라는 결정적 증거가 됐어요. 이후 P파의 굴절 양상까지 더해 내핵은 다시 고체라는 사실도 밝혀냈어요.",
  // 2026-10-11: 민감도특이도도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '민감도특이도': "오늘은 '민감도와 특이도'를 알아볼게요. 어떤 희귀병 검사의 정확도가 99%라도, 양성 판정을 받았다고 바로 '거의 확실히 걸렸다'고 볼 수는 없어요. 민감도는 실제 환자를 양성으로 정확히 잡아내는 비율, 특이도는 건강한 사람을 음성으로 정확히 판정하는 비율인데, 아무리 정교한 검사도 위양성·위음성이라는 오류를 완전히 없애지는 못해요. 핵심은 유병률이에요. 어떤 병의 유병률이 0.1%라면 만 명 중 환자는 열 명뿐인데, 특이도 99%의 검사조차 나머지 9,990명 중 약 백 명을 잘못 양성으로 판정해서, 양성 판정자 중 실제 환자 비율인 양성예측도는 10%도 안 될 수 있어요.",
  // 2026-10-13: 몽타주도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '몽타주': "오늘은 '몽타주'를 알아볼게요. 소련의 영화감독 레프 쿨레쇼프는 배우의 무표정한 얼굴에 수프 그릇, 관, 노는 아이의 장면을 각각 이어 붙였는데, 같은 얼굴에서 관객은 배고픔, 슬픔, 다정함을 서로 다르게 읽어냈어요. 이 쿨레쇼프 효과는 영화적 의미가 한 장면이 아니라 장면과 장면의 결합에서 생긴다는 걸 보여줘요. 세르게이 예이젠시테인은 이질적인 쇼트를 의도적으로 충돌시켜 제3의 의미를 만드는 변증법적 몽타주로 이 원리를 체계화했어요. 반면 앙드레 바쟁은 몽타주가 현실을 감독 의도대로 재단한다고 비판하며, 미장센과 롱테이크로 현실의 모호함을 그대로 존중해야 한다고 맞섰어요.",
  // 2026-10-15: 코즈의정리도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '코즈의정리': "오늘은 '코즈의 정리'를 알아볼게요. 목장주의 소가 옆 농지의 곡식을 짓밟는다면, 전통적인 경제학은 정부가 세금이나 규제로 개입해야 한다고 봤어요. 그런데 1960년 경제학자 로널드 코즈는 재산권만 명확하면 당사자끼리 협상해서 시장이 스스로 효율적인 결과에 도달한다고 반박했어요. 협상 비용이 거의 들지 않는다면 누가 애초에 권리를 갖든 최종 결과는 똑같다는 게 핵심이에요. 다만 당사자가 많아지거나 정보가 불완전해지면 거래비용이 커져 협상이 무너지고, 그때는 정부 개입이 다시 필요해질 수 있어요.",
  // 2026-10-17: 르샤틀리에의원리도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '르샤틀리에의원리': "오늘은 '르 샤틀리에의 원리'를 알아볼게요. 20세기 초 독일 화학자들은 질소와 수소로 암모니아를 합성하려다, 반응이 어느 지점부터 더 늘지 않는 벽에 부딪혔어요. 프랑스 화학자 앙리 르 샤틀리에는 이게 멈춘 게 아니라, 정반응과 역반응이 같은 속도로 계속 일어나는 동적평형이라고 설명했어요. 그는 더 나아가 평형 상태의 계에 농도, 압력, 온도 같은 외부 조건 변화가 가해지면, 계가 그 변화를 상쇄하는 방향으로 스스로 이동해 새로운 평형에 도달한다는 원리를 제시했어요. 압력을 높이면 기체 몰수가 줄어드는 방향으로 평형이 이동해요.",
  // 2026-10-19: 초과회복이론도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '초과회복이론': "오늘은 '초과회복 이론'을 알아볼게요. 마라톤 선수들은 대회 직전 오히려 훈련량을 줄이는 테이퍼링 기간을 가져요. 1936년 캐나다의 내분비학자 한스 셀리에는 쥐에게 여러 스트레스를 줬을 때 몸이 경보, 저항, 소진이라는 같은 3단계로 반응한다는 일반적응증후군을 발견했고, 이게 운동생리학의 초과회복 이론으로 이어졌어요. 훈련 자극을 받으면 몸은 일시적으로 기능이 떨어지지만, 충분히 쉬면 원래 수준을 넘어서는 지점까지 올라가요. 다만 휴식이 너무 짧으면 정점 전에 다음 자극을 맞아 오히려 기능이 떨어지고, 너무 길면 회복으로 얻은 이득이 다시 사라져요.",
  // 2026-11-21: 신장단축주기도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아졌음.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '신장단축주기': "오늘은 '신장-단축 주기'를 알아볼게요. 제자리에서 뛸 때, 가만히 서서 바로 뛰는 것보다 무릎을 살짝 굽혔다가 뛰는 쪽이 더 높이 뛰어요. 근육을 먼저 늘인 다음 곧바로 수축시키면 단순히 수축만 할 때보다 훨씬 큰 힘을 내는데, 이 현상을 신장-단축 주기(SSC)라고 불러요. 신장 국면에서 힘줄 같은 직렬탄성요소에 탄성 에너지가 저장됐다가 단축 국면에서 운동에너지로 더해지고, 급격한 신장이 일으키는 신장반사까지 더해져 힘이 커져요. 다만 전환 시간이 길어지면 저장된 에너지가 열로 흩어져 사라지기 때문에, 이 시간을 줄이도록 설계된 훈련이 플라이오메트릭 트레이닝이에요.",
  // 2026-11-29: 소나타형식도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '소나타형식': "오늘은 '소나타 형식'을 알아볼게요. 교향곡이나 소나타의 1악장을 듣다 보면, 초반에 들었던 멜로디가 중간엔 낯설게 뒤틀리다가 끝에 가서 거의 그대로 돌아오는 기시감이 들어요. 18세기 후반 하이든과 모차르트, 이후 베토벤이 다듬은 이 틀을 음악학에서는 소나타 형식이라 불러요. 제시부에서는 으뜸조로 나온 첫 주제와 딸림조로 나온 두 번째 주제가 조성적으로 대립하고, 발전부에서는 이 주제들이 조각나고 여러 조성을 떠돌며 불안정해져요. 그런데 재현부에 이르면 딸림조였던 두 번째 주제가 으뜸조로 통합되어 나타나면서, 애초의 조성적 대립이 완전히 해소돼요. 안정에서 출발해 불안정을 거쳐 더 높은 차원의 안정으로 돌아오는 이 흐름은, '질서-일탈-복귀'라는 보편적 서사 구조의 사례로 국어·영어 비문학 지문에서 자주 소환돼요.",
  // 2026-12-01: 사료비판도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '사료비판': "오늘은 '사료 비판'을 알아볼게요. 다락방에서 발견한 낡은 일기장 한 장만으로 역사책을 다시 쓸 수는 없어요. 19세기 역사가 랑케는 역사학을 엄밀한 학문으로 세우려고 사료 검증 절차를 발전시켰는데, 먼저 사료가 위조되지 않은 진짜인지 가려내는 외적 비판을 거치고, 내용을 얼마나 믿을 수 있는지 평가하는 내적 비판으로 넘어가요. 랑케는 이 절차를 거치면 역사가도 객관적 사실에 도달할 수 있다고 믿었고, 이런 입장을 실증주의 역사학이라 불러요. 다만 사료란 당대 사람이 무엇을 기록할지 선택한 결과물이라서, 아무리 검증해도 그 선택에 이미 특정한 관점이 스며들어 있다는 반론도 있어요.",
  // 2026-12-03: PID제어도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  'PID제어': "오늘은 'PID 제어'를 알아볼게요. 자동차의 크루즈 컨트롤은 언덕에서도 속도를 거의 일정하게 유지하는데, 이런 자동 조절 장치의 뿌리를 거슬러 올라가면 18세기 제임스 와트가 증기기관에 달았던 원심 조속기가 나와요. 오차가 벌어진 방향과 반대로 반응해 시스템을 안정시키는 게 음성 피드백이고, 오차를 증폭시켜 폭주로 이어지는 게 양성 피드백이에요. PID 제어는 오차 크기에 반응하는 비례항, 누적된 오차를 없애는 적분항, 오차의 변화 속도에 미리 반응하는 미분항을 결합해 더 정확하고 안정적으로 목표값을 따라가요. 다만 반응을 민감하게 하면 빠르지만 불안정해지고, 둔감하게 하면 안정적이지만 느려지는 트레이드오프가 있어요.",
  // 2026-12-05: 자기결정성이론도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '자기결정성이론': "오늘은 '자기결정성이론'을 알아볼게요. 1971년 심리학자 데시는 사람들에게 퍼즐을 풀게 하면서 한 집단에는 풀 때마다 돈을 주고 다른 집단엔 주지 않았는데, 돈을 받은 집단이 오히려 쉬는 시간에 퍼즐을 덜 가지고 노는 역설을 발견했어요. 이 현상에서 출발한 자기결정성이론은 인간에게 자율성, 유능감, 관계성이라는 세 가지 심리적 욕구가 있고, 이 욕구가 충족될수록 내재적 동기가 강해진다고 봐요. 흥미롭던 행동에 외적 보상이 더해지면 그 원인을 보상으로 재해석해 보상이 사라지면 행동도 함께 사라지는 과잉정당화 효과가 나타나요.",
  // 2026-12-07: 루소의일반의지도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '루소의일반의지': "오늘은 '루소의 일반의지'를 알아볼게요. 학급 투표에서 여섯 명이 찬성해도 전부 개인적인 이유였다면 그 결과를 '우리 반 전체의 뜻'이라 부를 수 있을까요. 1762년 루소는 『사회계약론』에서 이 질문을 던지며 일반의지라는 개념을 제시해요. 그는 홉스처럼 주권을 통치자에게 넘기는 게 아니라, 사회계약 뒤에도 주권이 인민 전체에게 그대로 남는다고 봤어요. 전체의지는 개개인의 사사로운 의지를 단순히 더한 합계일 뿐이지만, 일반의지는 그 이해관계들이 서로 상쇄되고 남은 공동체 전체의 공익을 향해요. 그리고 이 일반의지는 대표자에게 넘길 수도, 입법·사법·행정으로 쪼갤 수도 없다고 설명해요.",
  // 2026-12-09: 계산복잡도이론과P-NP문제도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '계산복잡도이론과P-NP문제': "오늘은 '계산 복잡도 이론과 P-NP 문제'를 알아볼게요. 외판원이 열 개가 넘는 도시를 한 번씩만 들러 가장 짧은 경로로 돌아오려 하면, 도시 수가 늘수록 따져볼 경로가 폭발적으로 늘어 풀이 자체가 사실상 불가능해져요. 그런데 누군가 경로 하나를 들고 와 '이게 맞냐'고 물으면, 거리를 더해보기만 하면 금방 확인돼요. 입력이 커져도 비교적 완만하게 풀리는 문제를 P, 풀이는 어려워도 검증은 쉬운 문제를 NP라 부르고, 이 둘이 같은지를 묻는 게 밀레니엄 문제 중 하나인 'P는 NP와 같은가'예요. 오늘날 널리 쓰이는 공개키 암호도 큰 수를 소인수로 분해하기는 어렵지만 확인은 쉽다는 이 비대칭성에 기대고 있어요.",
  // 2026-12-11: 스타니슬라프스키시스템과메소드연기도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '스타니슬라프스키시스템과메소드연기': "오늘은 '스타니슬라프스키 시스템과 메소드 연기'를 알아볼게요. 19세기 말 러시아 배우들의 과장된 연기에 의문을 품은 콘스탄틴 스타니슬라프스키는, 배우가 겉모습만 흉내 내는 대신 인물의 내면을 실제로 체험하도록 훈련시키는 '시스템'을 고안했어요. 자신의 실제 경험을 끌어오는 정서 기억, '내가 이 인물이라면'이라고 묻는 매직 이프, 모든 장면을 하나로 꿰는 초목표와 관통행동이 핵심이에요. 이 발상은 미국으로 건너가 리 스트라스버그의 메소드 연기로 발전해 말론 브란도, 로버트 드 니로의 연기 철학이 됐어요. 반대로 베르톨트 브레히트는 관객이 감정에 몰입할수록 비판적 사고를 잃는다며, 거리를 두고 관찰하게 하는 소격효과를 제시했어요.",
  // 2026-12-13: 인지부조화도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '인지부조화': "오늘은 '인지부조화'를 알아볼게요. 1954년 사회심리학자 레온 페스팅거는 종말을 예언한 한 집단을 관찰했는데, 예언이 빗나갔는데도 신도들은 믿음을 버리기는커녕 '신이 세상을 구원했다'며 더 열정적으로 전도에 나섰어요. 믿음과 행동 사이에 긴장이 생기면 사람은 행동이나 신념을 바꾸거나 새로운 합리화를 덧붙여 긴장을 해소해요. 페스팅거와 칼스미스의 1959년 실험에서는 거짓말의 대가로 1달러를 받은 집단이 20달러를 받은 집단보다 과제를 더 재미있었다고 평가했는데, 보상이 클수록 설득도 커진다는 상식을 뒤집는 이 최소 정당화 효과는 국어·영어 비문학 지문의 단골 소재예요.",
  // 2026-12-15: 레드퀸가설도 릴스 내레이션이 없어 findDraftSummary()의 한 줄 인용문만 쓰이며 짧아짐.
  // 같은 방식으로 hook/concepts 절을 바탕으로 보강.
  '레드퀸가설': "오늘은 '레드퀸 가설'을 알아볼게요. 1973년 진화생물학자 밴 베일런은 화석 기록을 분석하다가, 생물이 아무리 진화해도 멸종률은 줄어들지 않는다는 역설을 발견했어요. 경쟁자나 포식자, 병원체도 함께 진화하기 때문에 상대적인 생존 조건은 조금도 나아지지 않거든요. 그는 거울 나라에서 아무리 달려도 제자리인 '레드퀸'의 대사를 빌려와 이론에 이름을 붙였어요. 핵심은 생존이 절대적 능력이 아니라 경쟁자와 비교한 상대적 위치에 달려 있다는 공진화와 상대적 적합도, 그리고 병원체와 면역체계가 끝없이 공방을 벌이는 숙주-기생체 모델이에요.",
};

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}
function getTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`));
  return m ? decodeEntities(m[1].trim()) : '';
}
function extractThumbnail(description) {
  const m = description.match(/<img[^>]+src="([^"]+)"/);
  return m ? m[1] : '';
}
function cleanTitle(title) {
  return title.replace(/^[^|]*\|\s*/, '').trim();
}
function displayTitleOf(title) {
  return title.replace(/^오늘의 배경지식 한 스푼_/, '').replace(/_옥길동[^_]*$/, '').replace(/^옥길동[^_]*$/, '') || title;
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function normalize(s) {
  return s.replace(/\([^)]*\)/g, '').replace(/[_\s\-·:]/g, '')
    .replace(/(의|와|과|와의|과의)/g, '').replace(/가설$/, '').trim();
}
function trimNarration(text) {
  const sentences = text.split(/(?<=[.요다임]\.)\s*/).filter(Boolean);
  if (sentences.length > 1) sentences.pop();
  return sentences.join(' ').trim();
}

async function main() {
  const res = await fetch('https://rss.blog.naver.com/jessie5599.xml');
  if (!res.ok) throw new Error('RSS fetch failed: ' + res.status);
  const xml = await res.text();
  const itemBlocks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];

  let items = itemBlocks.map((block) => {
    const description = getTag(block, 'description');
    return {
      category: getTag(block, 'category').replace(/^[■□●]\s*/, ''),
      title: cleanTitle(getTag(block, 'title')),
      // PC 버전(blog.naver.com)은 네이버가 항상 noindex를 걸어두고, 모바일 버전(m.blog.naver.com)만 index로 열어둔다.
      // 우리 아카이브가 PC 링크를 그대로 걸어두면 구글이 그 링크를 따라가서 noindex를 보고 색인에서 빼버린다.
      link: getTag(block, 'link').replace('https://blog.naver.com/', 'https://m.blog.naver.com/'),
      pubDate: getTag(block, 'pubDate'),
      thumbnail: extractThumbnail(description),
    };
  }).filter((it) => it.category === '지식한스푼' || it.category === '배경지식한스푼');

  items.sort((a, b) => new Date(a.pubDate) - new Date(b.pubDate));
  // RSS는 최근 글 50개만 주기 때문에, 오래된 글이 피드에서 빠지면 Day 번호가 밀린다.
  // 그래서 이미 만든 회차는 scripts/archive-items.json에 저장해 두고(번호 고정), RSS에서 새로 나온 글만 뒤에 이어 붙인다.
  const CACHE_PATH = path.join(__dirname, 'archive-items.json');
  const cache = fs.existsSync(CACHE_PATH) ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8')) : [];
  // 예전에 캐시에 저장된 PC 링크도 모바일 링크로 바로잡는다(2026-09-28, noindex 문제 발견).
  cache.forEach((c) => { c.link = String(c.link).replace('https://blog.naver.com/', 'https://m.blog.naver.com/'); });
  const keyOf = (l) => String(l).split('?')[0];
  const knownKeys = new Set(cache.map((c) => keyOf(c.link)));
  const fresh = items.filter((it) => !knownKeys.has(keyOf(it.link)));
  let nextDay = cache.reduce((m, c) => Math.max(m, c.day), 0) + 1;
  fresh.forEach((it) => { it.day = nextDay++; it.displayTitle = displayTitleOf(it.title); });

  // 내레이션/초안 텍스트 매칭
  const narrationFiles = fs.readdirSync(NARRATIONS_DIR).filter((f) => f.endsWith('.txt'));
  const narrationMap = {};
  narrationFiles.forEach((f) => {
    narrationMap[f.replace(/\.txt$/, '')] = fs.readFileSync(path.join(NARRATIONS_DIR, f), 'utf8').trim();
  });

  function draftPathFor(topic) {
    const candidates = [
      path.join(DRAFTS_ROOT, `블로그초안_배경지식한스푼_${topic}.md`),
      path.join(DRAFTS_SUB, `블로그초안_배경지식한스푼_${topic}.md`),
    ];
    return candidates.find((p) => fs.existsSync(p)) || null;
  }
  function findDraftSummary(topic) {
    const p = draftPathFor(topic);
    if (!p) return '';
    const m = fs.readFileSync(p, 'utf8').match(/\*\*"([^"]+)"\*\*/);
    return m ? m[1] : '';
  }

  const draftTopicsRoot = fs.readdirSync(DRAFTS_ROOT)
    .filter((f) => f.startsWith('블로그초안_배경지식한스푼_') && f.endsWith('.md'))
    .map((f) => f.replace('블로그초안_배경지식한스푼_', '').replace(/\.md$/, ''));
  const draftTopicsSub = fs.readdirSync(DRAFTS_SUB)
    .filter((f) => f.startsWith('블로그초안_배경지식한스푼_') && f.endsWith('.md'))
    .map((f) => f.replace('블로그초안_배경지식한스푼_', '').replace(/\.md$/, ''));
  const topicKeys = Array.from(new Set([...Object.keys(narrationMap), ...draftTopicsRoot, ...draftTopicsSub]));

  function matchTopic(title) {
    const norm = normalize(title);
    return [...topicKeys].sort((a, b) => b.length - a.length).find((k) => norm.includes(normalize(k)));
  }

  fresh.forEach((it) => {
    const topic = matchTopic(it.title);
    it.topic = topic || null;
    if (SUMMARY_OVERRIDES[topic]) {
      it.summary = SUMMARY_OVERRIDES[topic];
    } else if (topic && narrationMap[topic]) {
      it.summary = trimNarration(narrationMap[topic]);
    } else if (topic) {
      it.summary = findDraftSummary(topic);
    } else {
      it.summary = '';
    }
  });

  items = [...cache, ...fresh];
  fs.writeFileSync(CACHE_PATH, JSON.stringify(items.map((it) => ({ day: it.day, displayTitle: it.displayTitle, thumbnail: it.thumbnail, summary: it.summary, link: it.link })), null, 1));

  const missing = fresh.filter((it) => !it.summary);
  if (missing.length) {
    console.warn('경고: 요약을 찾지 못한 항목', missing.map((m) => `Day ${m.day} ${m.title}`));
  }

  // ---- 정적 페이지 생성 ----
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const SITE_HEAD = (title, description, canonical) => `<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/png" href="../assets/favicon.png">
<meta property="og:type" content="article">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="제씨영어입시학원">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="https://jessie5599.github.io/assets/og-image-v2.png">
<meta name="twitter:card" content="summary">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css">`;

  const SHARED_STYLE = `
  :root{
    --navy:#1B2A41; --navy-deep:#101C2C; --teal:#128F76; --teal-soft:#DCEFEA;
    --orange:#E67E22; --cream:#F7F5F0; --paper:#FFFFFF; --ink:#2B2B2B;
    --ink-soft:#5B6472; --line:#E3DFD5;
  }
  *{box-sizing:border-box;}
  html{scroll-behavior:smooth;}
  body{margin:0;font-family:'Pretendard',sans-serif;background:var(--cream);color:var(--ink);line-height:1.65;}
  h1,h2,h3{font-family:'Gowun Dodum',sans-serif;margin:0;color:var(--navy);}
  a{color:inherit;text-decoration:none;}
  img{max-width:100%;display:block;}
  .wrap{max-width:760px;margin:0 auto;padding:0 24px;}
  header{position:sticky;top:0;z-index:50;background:rgba(247,245,240,0.92);backdrop-filter:blur(6px);border-bottom:1px solid var(--line);}
  .nav{display:flex;align-items:center;justify-content:space-between;padding:16px 24px;max-width:1120px;margin:0 auto;}
  .brand{font-family:'Gowun Dodum',sans-serif;font-weight:700;font-size:21px;color:var(--navy);}
  .brand span{color:var(--teal);}
  .navlinks{display:flex;gap:24px;font-size:16px;font-weight:500;color:var(--navy);}
  .navlinks a{padding:6px 0;border-bottom:2px solid transparent;transition:border-color .2s;}
  .navlinks a:hover, .navlinks a.active{border-color:var(--orange);}
  .nav-cta{background:var(--orange);color:#fff;padding:9px 18px;border-radius:3px;font-size:16px;font-weight:600;white-space:nowrap;}
  .nav-right{display:flex;align-items:center;gap:12px;}
  .nav-toggle{display:none;flex-direction:column;justify-content:center;gap:5px;width:32px;height:32px;background:none;border:none;cursor:pointer;padding:0;}
  .nav-toggle span{display:block;width:100%;height:2px;background:var(--navy);border-radius:2px;}
  @media(max-width:760px){
    .nav-toggle{display:flex;}
    .navlinks{
      display:none;position:absolute;top:100%;left:0;right:0;
      flex-direction:column;gap:0;background:var(--paper);
      border-bottom:1px solid var(--line);padding:4px 24px 12px;
      box-shadow:0 8px 16px rgba(0,0,0,0.06);
    }
    .navlinks.open{display:flex;}
    .navlinks a{padding:12px 4px;border-bottom:1px solid var(--line);}
    .navlinks a:last-child{border-bottom:none;}
  }
  footer{background:var(--navy-deep);color:#B9C2CE;padding:32px 0;}
  .footer-inner{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;font-size:15px;}
  .footer-inner .brand{color:#B9C2CE;}
  .footer-inner .brand span{color:var(--teal);}
`;

  const HEADER = `<header>
  <div class="nav">
    <a href="../index.html" class="brand">제씨<span>영어</span>입시학원</a>
    <nav class="navlinks" id="navlinks">
      <a href="../index.html#about">학원소개</a>
      <a href="../index.html#director">원장소개</a>
      <a href="../index.html#curriculum">커리큘럼</a>
      <a href="../index.html#locations">학원안내</a>
      <a href="../index.html#news">소식</a>
      <a href="../archive.html" class="active">아카이브</a>
    </nav>
    <div class="nav-right">
      <a href="../index.html#contact" class="nav-cta">상담 신청</a>
      <button class="nav-toggle" id="navToggle" aria-label="메뉴 열기" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</header>`;

  const NAV_SCRIPT = `<script>
(function(){
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navlinks');
  if(!toggle || !links) return;
  toggle.addEventListener('click', function(){
    var isOpen = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
})();
</script>`;

  const FOOTER = `<footer>
  <div class="wrap footer-inner">
    <div class="brand">제씨<span>영어</span>입시학원</div>
    <p style="margin:0;">부천시 범안로 231-15 옥길중앙타워 1002호 · 010-8040-5599</p>
  </div>
</footer>`;

  // ---- 상세 페이지 ----
  items.forEach((it) => {
    const pageTitle = `${it.displayTitle} — 배경지식 한 스푼 (Day ${it.day}) | 제씨영어입시학원`;
    const canonical = `https://jessie5599.github.io/archive/${it.day}.html`;
    const altText = `옥길동 영어학원 제씨영어입시학원 - ${it.displayTitle} 카드뉴스`;
    const html = `<!doctype html>
<html lang="ko">
<head>
${SITE_HEAD(pageTitle, it.summary.slice(0, 110), canonical)}
<style>
${SHARED_STYLE}
  .detail-head{padding:32px 0 8px;}
  .detail-head-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;}
  .k-day{display:inline-block;padding:3px 10px;border-radius:12px;font-size:13.5px;font-weight:700;background:var(--teal-soft);color:var(--teal);}
  .detail-head h1{font-size:24px;line-height:1.5;font-weight:600;}
  .detail-thumb{width:100%;max-width:420px;aspect-ratio:1/1;object-fit:cover;border-radius:8px;margin:24px auto;box-shadow:0 8px 24px rgba(27,42,65,0.12);background:var(--teal-soft);}
  .detail-summary{font-size:17.5px;line-height:1.8;color:var(--ink);padding:0 0 32px;}
  .detail-link{display:inline-block;margin:0 0 64px;font-size:16.5px;font-weight:600;color:#fff;background:var(--teal);padding:11px 20px;border-radius:4px;}
  .back-link{font-size:15.5px;color:var(--ink-soft);display:inline-block;flex-shrink:0;}
  .back-link-bottom{margin-top:24px;}
</style>
</head>
<body>
${HEADER}
<div class="wrap">
  <div class="detail-head">
    <div class="detail-head-top">
      <span class="k-day">Day ${it.day}</span>
      <a class="back-link" href="basic-knowledge.html">← 목록으로 돌아가기</a>
    </div>
    <h1>${esc(it.displayTitle)}</h1>
  </div>
  <img class="detail-thumb" src="${it.thumbnail}" referrerpolicy="no-referrer" loading="lazy" alt="${esc(altText)}">
  <p class="detail-summary">${esc(it.summary)}</p>
  <a class="detail-link" href="${it.link}" target="_blank" rel="noopener">네이버 블로그에서 전체 글 보기 →</a>
  <div><a class="back-link back-link-bottom" href="basic-knowledge.html">← 목록으로 돌아가기</a></div>
</div>
${FOOTER}
${NAV_SCRIPT}
</body>
</html>`;
    fs.writeFileSync(path.join(OUT_DIR, `${it.day}.html`), html, 'utf8');
  });

  // ---- 배경지식 한 스푼 목록 페이지 (basic-knowledge.html, basic-knowledge-2.html, ...) : 한 페이지 15개씩, 최신순 ----
  const PER_PAGE = 15;
  const sortedDesc = [...items].sort((a, b) => b.day - a.day);
  const totalPages = Math.max(1, Math.ceil(sortedDesc.length / PER_PAGE));
  const pageFile = (n) => (n === 1 ? 'basic-knowledge.html' : `basic-knowledge-${n}.html`);
  const listDesc = '옥길동·범박동·소사동 학생들을 위해 국어·영어 지문에 자주 나오는 배경지식을 정리한 아카이브입니다.';

  for (let pg = 1; pg <= totalPages; pg++) {
    const listRows = sortedDesc.slice((pg - 1) * PER_PAGE, pg * PER_PAGE).map((it) => {
      const label = `옥길동 영어학원 제씨영어입시학원 — 배경지식 한 스푼: ${it.displayTitle}`;
      return `      <li><a href="${it.day}.html"><span class="k-day">Day ${it.day}</span><span class="k-label">${esc(label)}</span></a></li>`;
    }).join('\n');

    let pager = '';
    if (totalPages > 1) {
      const parts = [];
      if (pg > 1) parts.push(`<a href="${pageFile(pg - 1)}" rel="prev">이전</a>`);
      for (let n = 1; n <= totalPages; n++) {
        parts.push(n === pg ? `<span class="cur" aria-current="page">${n}</span>` : `<a href="${pageFile(n)}">${n}</a>`);
      }
      if (pg < totalPages) parts.push(`<a href="${pageFile(pg + 1)}" rel="next">다음</a>`);
      pager = `\n<nav class="pager" aria-label="페이지 이동">${parts.join('')}</nav>`;
    }

    const listTitle = pg === 1 ? '배경지식 한 스푼 아카이브 | 제씨영어입시학원' : `배경지식 한 스푼 아카이브 (${pg}페이지) | 제씨영어입시학원`;
    const listCanonical = `https://jessie5599.github.io/archive/${pageFile(pg)}`;
    const listHtml = `<!doctype html>
<html lang="ko">
<head>
${SITE_HEAD(listTitle, listDesc, listCanonical)}
<style>
${SHARED_STYLE}
  .page-head{padding:40px 0 20px;}
  .page-head .eyebrow{color:var(--teal);font-weight:600;font-size:15px;letter-spacing:.03em;}
  .page-head h1{font-size:28px;line-height:1.4;font-weight:600;margin-top:8px;}
  .page-head p{color:var(--ink-soft);font-size:17px;margin-top:10px;}
  .back-link{font-size:15.5px;color:var(--ink-soft);display:inline-block;}
  .k-list{list-style:none;margin:0;padding:0 0 72px;border-top:1px solid var(--line);}
  .k-list li{border-bottom:1px solid var(--line);}
  .k-list a{display:flex;align-items:center;gap:12px;padding:14px 4px;font-size:16.5px;font-weight:500;color:var(--navy);transition:color .15s;}
  .k-list a:hover{color:var(--teal);}
  .k-list .k-day{flex-shrink:0;display:inline-block;padding:3px 10px;border-radius:12px;font-size:13.5px;font-weight:700;background:var(--teal-soft);color:var(--teal);}
  .k-list .k-label{flex:1;}
  .pager{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;padding:0 0 72px;}
  .pager a,.pager span{min-width:36px;padding:8px 12px;text-align:center;border:1px solid var(--line);border-radius:6px;font-size:16px;background:var(--paper);color:var(--navy);}
  .pager a:hover{border-color:var(--teal);color:var(--teal);}
  .pager .cur{background:var(--teal);border-color:var(--teal);color:#fff;font-weight:700;}
</style>
</head>
<body>
${HEADER}
<section class="page-head">
  <div class="wrap">
    <a class="back-link" href="../archive.html">← 아카이브 홈으로</a>
    <span class="eyebrow" style="display:block;margin-top:16px;">ARCHIVE</span>
    <h1>배경지식 한 스푼 아카이브</h1>
    <p>지문마다 자주 나오는 배경지식을 하나씩 정리했습니다. 제목을 누르면 자세한 설명을 볼 수 있어요.</p>
  </div>
</section>
<section class="wrap">
  <ul class="k-list"${totalPages > 1 ? ' style="padding-bottom:32px"' : ''}>
${listRows}
  </ul>${pager}
</section>
${FOOTER}
${NAV_SCRIPT}
</body>
</html>`;
    fs.writeFileSync(path.join(OUT_DIR, pageFile(pg)), listHtml, 'utf8');
  }

  // ---- 아카이브 허브 페이지 (archive.html, 사이트 루트) — 4개 시리즈 카테고리 선택 화면 ----
  const CATEGORIES = [
    {
      name: '배경지식 한 스푼',
      desc: '국어·영어 지문에 자주 나오는 배경지식을 하나씩 정리했어요.',
      href: 'archive/basic-knowledge.html',
      count: `${items.length}편`,
      ready: true,
    },
    {
      name: '낯선단어 쪼개보기',
      desc: '낯선 영단어를 어원(뿌리)으로 쪼개서 뜻을 추론해보는 시리즈예요.',
      href: 'archive/word-breakdown.html',
      count: '32편',
      ready: true,
    },
    {
      name: '쏙쏙어법 한 조각',
      desc: '중등부터 수능까지 이어지는 어법 포인트를 하나씩 짚어보는 시리즈예요.',
      href: 'archive/soksok-grammar.html',
      count: '31편',
      ready: true,
    },
    {
      name: '거친구문 길들이기',
      desc: '도치·생략처럼 날뛰는 구문을 붙잡아 뜯어서 설명하는 시리즈예요.',
      href: 'archive/rough-syntax.html',
      count: '30편',
      ready: true,
    },
  ];

  const hubCards = CATEGORIES.map((c) => {
    const inner = `<div class="hub-card-top"><h3>${esc(c.name)}</h3><span class="hub-count${c.ready ? '' : ' hub-count-soon'}">${esc(c.count)}</span></div><p class="hub-desc">${esc(c.desc)}</p>`;
    return c.ready
      ? `      <a class="hub-card" href="${c.href}">${inner}</a>`
      : `      <div class="hub-card hub-card-disabled">${inner}</div>`;
  }).join('\n');

  const hubTitle = '콘텐츠 아카이브 | 제씨영어입시학원';
  const hubDesc = '배경지식 한 스푼, 낯선단어 쪼개보기, 쏙쏙어법 한 조각, 거친구문 길들이기 시리즈를 모아뒀습니다.';
  const hubCanonical = 'https://jessie5599.github.io/archive.html';
  const hubHtml = `<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(hubTitle)}</title>
<meta name="description" content="${esc(hubDesc)}">
<link rel="canonical" href="${hubCanonical}">
<link rel="icon" type="image/png" href="assets/favicon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="제씨영어입시학원">
<meta property="og:title" content="${esc(hubTitle)}">
<meta property="og:description" content="${esc(hubDesc)}">
<meta property="og:url" content="${hubCanonical}">
<meta property="og:image" content="https://jessie5599.github.io/assets/og-image-v2.png">
<meta name="twitter:card" content="summary">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css">
<style>
${SHARED_STYLE.replace(/\.\.\//g, '')}
  .page-head{padding:48px 0 24px;}
  .page-head .eyebrow{color:var(--teal);font-weight:600;font-size:15px;letter-spacing:.03em;}
  .page-head h1{font-size:30px;line-height:1.4;font-weight:600;margin-top:8px;}
  .page-head p{color:var(--ink-soft);font-size:17px;margin-top:10px;}
  .hub-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:18px;padding:8px 0 72px;}
  @media(max-width:640px){ .hub-grid{grid-template-columns:1fr;} }
  .hub-card{
    display:block;background:var(--paper);border:1px solid var(--line);border-radius:8px;
    padding:22px;transition:box-shadow .2s, transform .2s;
  }
  a.hub-card:hover{box-shadow:0 10px 24px rgba(27,42,65,0.09);transform:translateY(-2px);}
  .hub-card-disabled{opacity:.6;}
  .hub-card-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;}
  .hub-card h3{font-size:19px;font-weight:600;}
  .hub-count{flex-shrink:0;font-size:13.5px;font-weight:700;padding:3px 10px;border-radius:12px;background:var(--teal-soft);color:var(--teal);}
  .hub-count-soon{background:var(--line);color:var(--ink-soft);}
  .hub-desc{font-size:15.5px;color:var(--ink-soft);line-height:1.6;margin:0;}
</style>
</head>
<body>
<header>
  <div class="nav">
    <a href="index.html" class="brand">제씨<span>영어</span>입시학원</a>
    <nav class="navlinks" id="navlinks">
      <a href="index.html#about">학원소개</a>
      <a href="index.html#director">원장소개</a>
      <a href="index.html#curriculum">커리큘럼</a>
      <a href="index.html#locations">학원안내</a>
      <a href="index.html#news">소식</a>
      <a href="archive.html" class="active">아카이브</a>
    </nav>
    <div class="nav-right">
      <a href="index.html#contact" class="nav-cta">상담 신청</a>
      <button class="nav-toggle" id="navToggle" aria-label="메뉴 열기" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</header>
<section class="page-head">
  <div class="wrap">
    <span class="eyebrow">ARCHIVE</span>
    <h1>콘텐츠 아카이브</h1>
    <p>제씨영어입시학원이 꾸준히 쌓아가는 시리즈들을 카테고리별로 모아뒀어요. 카드를 누르면 해당 시리즈 목록으로 이동합니다.</p>
  </div>
</section>
<section class="wrap">
  <div class="hub-grid">
${hubCards}
  </div>
</section>
<footer>
  <div class="wrap footer-inner">
    <div class="brand">제씨<span>영어</span>입시학원</div>
    <p style="margin:0;">부천시 범안로 231-15 옥길중앙타워 1002호 · 010-8040-5599</p>
  </div>
</footer>
${NAV_SCRIPT}
</body>
</html>`;

  fs.writeFileSync(path.join(SITE_ROOT, 'archive.html'), hubHtml, 'utf8');

  // ---- sitemap.xml 갱신: 기존 항목은 보존하고 아카이브 URL만 다시 씀 ----
  const sitemapPath = path.join(SITE_ROOT, 'sitemap.xml');
  const existing = fs.readFileSync(sitemapPath, 'utf8');
  const nonArchiveUrls = (existing.match(/<url>[\s\S]*?<\/url>/g) || [])
    .filter((u) => !u.includes('/archive'));
  const archiveUrls = [
    `  <url>\n    <loc>https://jessie5599.github.io/archive.html</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/basic-knowledge.html</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    ...Array.from({ length: totalPages - 1 }, (_, i) => `  <url>\n    <loc>https://jessie5599.github.io/archive/basic-knowledge-${i + 2}.html</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`),
    ...items.map((it) => `  <url>\n    <loc>https://jessie5599.github.io/archive/${it.day}.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`),
    // 낯선단어 쪼개보기 시리즈 — 이 스크립트가 관리하는 게 아니라 수동으로 만든 페이지지만,
    // sitemap 재생성이 "/archive" 포함 항목을 전부 지우고 다시 쓰기 때문에 여기서 같이 챙겨야 안 없어진다.
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown.html</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-1.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-2.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-3.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-4.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-5.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-6.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-7.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-8.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-9.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-10.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-11.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-12.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/word-breakdown-13.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-14.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-15.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-16.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-17.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-18.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-19.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-20.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-21.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-22.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-23.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-24.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-25.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-26.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-27.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-28.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-29.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-30.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-31.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/word-breakdown-32.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    // 쏙쏙어법 한 조각 시리즈 — 마찬가지로 수동으로 만든 페이지, sitemap 재생성 시 같이 챙겨야 안 없어진다.
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar.html</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-1.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-2.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-3.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-4.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-5.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-6.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-7.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-8.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-9.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-10.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-11.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-12.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/soksok-grammar-13.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-14.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-15.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-16.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-17.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-18.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-19.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-20.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-21.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-22.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-23.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-24.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-25.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-26.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-27.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-28.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-29.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-30.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/soksok-grammar-31.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    // 거친구문 길들이기 시리즈 — 마찬가지로 수동으로 만든 페이지, sitemap 재생성 시 같이 챙겨야 안 없어진다.
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax.html</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-1.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-2.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-3.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-4.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-5.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-6.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-7.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-8.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-9.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-10.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-11.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-12.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>
    <loc>https://jessie5599.github.io/archive/rough-syntax-13.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-14.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-15.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-16.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-17.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-18.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-19.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-20.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-21.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-22.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-23.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-24.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-25.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-26.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-27.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-28.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-29.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    `  <url>\n    <loc>https://jessie5599.github.io/archive/rough-syntax-30.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${nonArchiveUrls.join('\n')}\n${archiveUrls.join('\n')}\n</urlset>\n`;
  fs.writeFileSync(sitemapPath, sitemap, 'utf8');

  console.log('완료:', items.length, '개 상세 페이지 + 목록 페이지 1개 + 허브 페이지 1개 + sitemap.xml 갱신');
}

main().catch((err) => { console.error(err); process.exit(1); });
