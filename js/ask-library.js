// Original study notes. Each reference is a Quran verse or a Sahih al-Bukhari number.
export const askLibrary = [];
function addTopic(topic, rows) {
    for (const [question, answer, refs] of rows) {
        askLibrary.push({ topic, question, answer, refs: refs.split(' ') });
    }
}

addTopic('Faith and doubts', [
    ['Why does Allah allow suffering?', 'The Quran describes fear, hunger and loss as tests. It also describes comfort and mercy for people who face them patiently. That gives us a way to respond without claiming to know why a particular person suffered.', '2:155 2:156 2:157 suffering'],
    ['Can I ask questions even if I believe?', 'Abraham asked how God brings the dead to life. He explained that he believed and wanted reassurance. His story makes room for sincere questions within faith.', '2:260'],
    ['What is the purpose of life?', 'The Quran connects our purpose with worshipping God. It describes life and death as a test of how well we act.', '51:56 67:2'],
    ['Do people have free will?', 'The Quran speaks both of people choosing a way toward God and of human will depending on God’s will. Both ideas matter in a discussion of destiny.', '76:29 76:30'],
    ['Why worship if Allah needs nothing?', 'The Quran describes God as independent of creation. It says that when we strive for good, we ourselves benefit.', '29:6 35:15'],
    ['Does wealth mean God approves of me?', 'The Quran challenges the idea that abundance always means honor or scarcity means humiliation. It turns our attention to how we treat orphans and the poor.', '89:15 89:16 89:17 89:18'],
    ['Can I be sad and still trust Allah?', 'Jacob grieved deeply over Joseph and brought his sorrow to God. His story shows that grief and trust can coexist.', '12:84 12:86'],
    ['What if my faith feels weak?', 'The Quran describes faith as something that can grow. It points to hearing God’s words and remembering Him as sources of strength.', '8:2 13:28'],
    ['How can I think about evidence for God?', 'The Quran invites reflection on the heavens, the earth and the rhythm of night and day. It also asks people to consider their own origins.', '3:190 52:35'],
    ['Is everyone responsible for someone else’s sins?', 'The Quran teaches personal accountability. Each person bears the consequences of their own deeds and does not carry another person’s burden of sin.', '6:164']
]);

addTopic('Knowing Allah', [
    ['Who is Allah?', 'Allah is the one God whom Muslims worship. Surah Al-Ikhlas describes Him as self-sufficient, without parent or child, and beyond comparison.', '112:1 112:2 112:3 112:4'],
    ['What is tawhid?', 'Tawhid means affirming God’s oneness. In worship this means directing devotion to Him alone.', '2:163 1:5'],
    ['Does Allah hear me when I pray?', 'God describes Himself as near and responsive to those who call on Him. The verse gives no timetable for receiving a particular outcome.', '2:186'],
    ['Can Allah forgive me after many sins?', 'The Quran calls people who have wronged themselves to keep hoping in God’s mercy and to turn back to Him.', '39:53 39:54'],
    ['How merciful is Allah?', 'The Quran describes God’s mercy as encompassing everything. It also offers forgiveness to those who repent and change their conduct.', '7:156 6:54'],
    ['Does God sleep?', 'Ayat al-Kursi describes God as constantly sustaining creation, untouched by drowsiness or sleep.', '2:255'],
    ['Does Allah know my private thoughts?', 'The Quran describes God as knowing even what a person whispers inwardly.', '50:16'],
    ['What are the beautiful names of Allah?', 'The Quran invites us to call on God by His beautiful names. Examples include the Creator, the Giver of Form and the Wise.', '7:180 59:24'],
    ['What does Allah look like?', 'The Quran says nothing resembles God. It also describes Him as hearing and seeing, without giving a physical portrait.', '42:11'],
    ['What is trust in Allah or tawakkul?', 'The Quran puts consultation and decision-making alongside trust in God. You can seek advice, make a decision and entrust the outcome to Him.', '3:159']
]);

addTopic('Prayer', [
    ['Why do Muslims pray?', 'Prayer is a way to remember Allah. The Quran also connects prayer with turning away from shameful and harmful behavior.', '20:14 29:45'],
    ['How do Muslims pray?', 'Daily salah follows a sequence of standing, reciting, bowing, rising, prostrating and sitting. Open the illustrated guide to follow one unit of prayer step by step.', '2:238 22:77 prayer'],
    ['Why five daily prayers?', 'A report in Sahih al-Bukhari describes the five prayers being prescribed during the Prophet’s night journey and ascent. The Quran describes prayer as a duty with set times.', 'b349 4:103'],
    ['Why face Mecca when praying?', 'Muslims turn toward the Sacred Mosque in Mecca because the Quran designates that direction for prayer. Worship is directed to Allah.', '2:144 1:5'],
    ['What is wudu?', 'Wudu is ritual washing before prayer. The Quran names the face, arms, head and feet in its instructions for purification.', '5:6'],
    ['What if water is unavailable for washing?', 'The Quran describes tayammum, purification using clean earth, when water cannot be found. It mentions wiping the face and hands.', '5:6'],
    ['How do I concentrate during salah?', 'The Quran praises humble attentiveness in prayer. One starting point is to recall why you are standing there and reflect on the words you recite.', '23:1 23:2 20:14'],
    ['What is dua?', 'Dua means calling on God. One Quranic example asks for good in this life and the next and protection from the Fire.', '2:186 2:201'],
    ['Can I pray while sitting if standing is difficult?', 'The Prophet taught a man to pray standing if able, sitting if unable to stand, and on his side if unable to sit.', 'b1117'],
    ['What makes Friday prayer special?', 'The Quran calls believers to pause trade and gather for remembrance when the Friday prayer is announced. Afterward, people may return to seeking their livelihood.', '62:9 62:10'],
    ['What if I forget a prayer?', 'The Prophet taught that someone who forgets a prayer should pray it upon remembering. The report specifically addresses forgetfulness.', 'b597']
]);

addTopic('Fasting and charity', [
    ['Why fast during Ramadan?', 'The Quran gives developing awareness of God as a purpose of fasting. It also connects Ramadan with the revelation of the Quran.', '2:183 2:185'],
    ['When does the daily fast begin and end?', 'The Quran permits eating and drinking until dawn becomes clear, then directs believers to complete the fast until nightfall.', '2:187'],
    ['What if someone is ill or traveling in Ramadan?', 'The Quran provides for making up an equal number of days later in cases of illness or travel. Ask a qualified scholar about individual circumstances.', '2:185'],
    ['What if I eat by accident while fasting?', 'The Prophet taught someone who eats or drinks out of forgetfulness to continue the fast.', 'b1933'],
    ['What is Laylat al-Qadr?', 'The Quran describes the Night of Decree as better than a thousand months and as a night of peace until dawn.', '97:1 97:3 97:5'],
    ['What is zakat?', 'Zakat is obligatory giving. The Quran pairs it with prayer and identifies categories of people who may receive it, including those in need.', '2:43 9:60'],
    ['Who can receive zakat?', 'The Quran lists eight categories, including poor people, those in debt and stranded travelers. Read the full verse for the other categories.', '9:60'],
    ['Is it better to give charity anonymously?', 'The Quran commends giving openly and says that giving privately to people in need is better for the giver.', '2:271'],
    ['Can a kind word count as charity?', 'The Prophet included kind speech and removing something harmful from a path among acts of charity. Giving can take forms other than money.', 'b2989'],
    ['What can spoil a charitable gift?', 'Reminding someone of a favor or hurting them afterward can undermine charity. The Quran says gentle words and forgiveness are better than a gift followed by harm.', '2:263 2:264']
]);

addTopic('Other faiths', [
    ['What do Muslims believe about Jesus?', 'The Quran honors Jesus, son of Mary, as the Messiah and a messenger of God. It rejects the idea that God has a son, a key difference from mainstream Christianity.', '4:171'],
    ['Do Muslims honor Mary?', 'Yes. The Quran describes angels telling Mary that God chose and purified her. It also recounts the announcement of Jesus’s birth.', '3:42 3:45'],
    ['Do Muslims believe in the virgin birth?', 'Yes. Mary asks how she could have a child when no man had touched her. The answer points to God’s power to create.', '3:47'],
    ['Did Jesus perform miracles?', 'The Quran describes Jesus healing people and bringing the dead to life by God’s permission.', '3:49'],
    ['Do Muslims believe in Moses?', 'Yes. The Quran includes Moses among the prophets whose revelations Muslims affirm and describes God speaking to him.', '2:136 4:164'],
    ['What does Islam say about the Torah and Gospel?', 'The Quran describes God revealing the Torah and the Gospel as guidance before the Quran.', '3:3 3:4'],
    ['Can someone be forced to become Muslim?', 'The Quran rejects compulsion in religion. It also asks whether people could be forced into belief.', '2:256 10:99'],
    ['How should Muslims treat non-Muslim neighbors?', 'The Quran encourages kindness to neighbors and justice toward people of other faiths who have not fought or expelled Muslims.', '4:36 60:8'],
    ['How should I discuss religion with a Christian friend?', 'The Quran encourages seeking common ground with people of earlier scriptures and discussing differences in the best manner.', '3:64 29:46'],
    ['Can Muslims insult other religions?', 'The Quran warns against insulting what others worship because it can provoke reciprocal insults against God.', '6:108']
]);

addTopic('Family and community', [
    ['Are women and men equally rewarded for good deeds?', 'The Quran promises forgiveness and reward to both women and men. It names qualities such as patience, honesty and generosity for both.', '33:35 16:97'],
    ['What is the purpose of marriage?', 'The Quran describes spouses finding tranquility together and speaks of affection and mercy between them.', '30:21'],
    ['How should spouses treat each other?', 'The Quran calls for kindness in married life and compares spouses to garments for one another, an image of intimacy and protection.', '4:19 2:187'],
    ['Can women inherit property?', 'The Quran explicitly recognizes a share for women as well as men in what relatives leave behind. Individual shares depend on the family circumstances.', '4:7'],
    ['How do I honor aging parents?', 'The Quran asks us to speak respectfully to aging parents, show humility and pray for mercy for them as they cared for us when we were small.', '17:23 17:24'],
    ['Can I disagree with my parents and still be kind?', 'The Quran gives an example of declining pressure to worship others alongside God while continuing to treat parents kindly.', '31:15'],
    ['What advice can I give my children?', 'Luqman advises his son to pray, encourage good, be patient and speak modestly. His advice covers both worship and everyday conduct.', '31:17 31:18 31:19'],
    ['Does Islam reject racism?', 'The Quran describes humanity as having a shared origin. Differences of people and tribes give us a chance to know one another. It measures honor by devotion to God.', '49:13'],
    ['What should I do when friends are fighting?', 'The Quran encourages believers to make peace between others and emphasizes fairness when resolving conflict.', '49:9 49:10'],
    ['How should I treat guests?', 'The Prophet linked faith with honoring guests, avoiding harm to neighbors and speaking well or keeping silent.', 'b6136']
]);

addTopic('Daily choices', [
    ['Why do intentions matter?', 'The Prophet taught that the value of a deed depends on the intention behind it. Two people can do the same outward act for very different reasons.', 'b1'],
    ['How can I manage anger?', 'The Prophet described real strength as self-control during anger. The Quran also praises people who restrain anger and pardon others.', 'b6114 3:134'],
    ['What is backbiting?', 'The Quran warns against speaking ill of people behind their backs. It pairs that warning with cautions about suspicion and spying.', '49:12'],
    ['What should I do before sharing a rumor?', 'The Quran urges checking reports before acting on them so that others are not harmed through ignorance.', '49:6'],
    ['Should I tell the truth against my family?', 'The Quran asks believers to stand for justice as witnesses even when the truth goes against themselves or close relatives.', '4:135'],
    ['How should I respond to an insult?', 'The Quran encourages responding to a bad act with something better and recognizes that doing so takes patience.', '41:34 41:35'],
    ['What does Islam say about waste?', 'The Quran permits enjoying food and drink while warning against excess. It also praises balance in spending.', '7:31 25:67'],
    ['Why avoid alcohol and gambling?', 'The Quran directs believers to avoid intoxicants and gambling. It identifies hostility and distraction from remembrance and prayer among the harms.', '5:90 5:91'],
    ['Why do Muslims avoid pork?', 'The Quran explicitly includes pork among prohibited foods. The same passage recognizes an exception for someone driven by necessity.', '2:173'],
    ['What does modesty mean for men and women?', 'The Quran addresses both men and women about lowering their gaze and guarding chastity. It also discusses how women dress.', '24:30 24:31']
]);

addTopic('Quran and prophets', [
    ['What is the Quran?', 'Muslims believe the Quran is a revelation from God, brought to the Prophet’s heart by the trustworthy Spirit in Arabic as guidance.', '26:192 26:193 26:194 26:195 2:185'],
    ['Who was Muhammad?', 'The Quran describes Muhammad as God’s messenger and the seal of the prophets. It presents his example as a model for believers.', '33:40 33:21'],
    ['What are the five pillars of Islam?', 'The Prophet named the testimony of faith, prayer, zakat, pilgrimage to the Sacred House and fasting in Ramadan.', 'b8'],
    ['What do Muslims believe about angels?', 'Belief in angels is part of Quranic teaching. Angels are described as servants who carry out God’s commands.', '2:285 66:6'],
    ['Why was the Quran revealed gradually?', 'The Quran explains that gradual revelation strengthened the Prophet’s heart and allowed him to recite it to people over time.', '25:32 17:106'],
    ['How should I read the Quran?', 'The Quran encourages measured recitation and reflection on its verses. One way to begin is to read a short passage slowly and consider its meaning.', '73:4 38:29'],
    ['Does Islam encourage learning?', 'The Quran speaks of teaching by the pen and includes a prayer asking God for greater knowledge.', '96:4 96:5 20:114'],
    ['Why does the Quran tell stories?', 'The Quran describes earlier stories as lessons for people who reflect. It says accounts of messengers also strengthened the Prophet’s heart.', '12:111 11:120'],
    ['Who built the Kaaba?', 'The Quran describes Abraham and Ishmael raising the foundations of the House while praying for God to accept their work.', '2:127'],
    ['What is Hajj?', 'Hajj is the pilgrimage to the Sacred House in Mecca. The Quran places that duty on those able to make the journey.', '3:97 22:27']
]);

addTopic('Hope and loss', [
    ['What happens after death?', 'The Quran describes an interval until resurrection, followed by a day when people receive the full consequences of their deeds.', '23:99 23:100 3:185'],
    ['How can resurrection be possible?', 'The Quran answers the question of how decayed bones can live again by pointing to the One who created them the first time.', '36:78 36:79'],
    ['What is Paradise like?', 'The Quran describes gardens with flowing rivers and a place where people hear greetings of peace instead of hurtful speech.', '2:25 56:25 56:26'],
    ['What is the Day of Judgment?', 'The Quran describes a day of just weighing when no one is wronged and even very small deeds come to light.', '21:47 99:7 99:8'],
    ['When will the world end?', 'The Quran says knowledge of the Hour rests with God alone. It gives no date for people to calculate.', '7:187'],
    ['Is it okay to cry when someone dies?', 'The Prophet wept at the death of his son Ibrahim. He expressed sadness and described his tears as mercy.', 'b1303'],
    ['What can I say after a loss?', 'The Quran describes people meeting loss by remembering that we belong to Allah and will return to Him. This is the meaning of Inna lillahi wa inna ilayhi raji’un.', '2:156'],
    ['How can I find comfort in hardship?', 'The Quran repeats that ease accompanies hardship. It encourages seeking help through patience and prayer.', '94:5 94:6 2:153'],
    ['Can small good deeds matter?', 'The Quran says even a tiny amount of good will be seen. A kind word is one example of a small act the Prophet counted as charity.', '99:7 b2989'],
    ['How do I repent after doing wrong?', 'The Quran describes remembering God, asking forgiveness and turning away from knowingly repeating the wrong. It connects repentance with doing good afterward.', '3:135 25:70']
]);

addTopic('Big questions', [
    ['Why do Islamic scholars or madhhabs disagree?', 'Scholars can differ about how a report reached us or what its wording means. SeekersGuidance explains how a difference can have a valid basis. For a specific ruling, ask a qualified teacher familiar with your school.', 'differences'],
    ['Can faith and studying nature go together?', 'The Quran invites people to examine the natural world, including rain, winds and living creatures, and to reflect on what they observe.', '2:164'],
    ['Why are there different languages and cultures?', 'The Quran describes the variety of human languages and colors as signs of God and invites different peoples to get to know each other.', '30:22 49:13'],
    ['Does everyone have to agree about religion?', 'The Quran acknowledges that God could have made everyone a single community. It encourages people to compete in doing good and leaves final judgment of differences to God.', '5:48'],
    ['Is it fair to judge people who never heard the message?', 'The Quran says God does not punish a people before sending a messenger. It also affirms that God wrongs no one. These principles do not tell us the fate of a particular person.', '17:15 4:40'],
    ['Can I be fair to someone I dislike?', 'The Quran explicitly warns against letting dislike of a group lead to injustice. It links fair treatment with awareness of God.', '5:8'],
    ['What if I do not know the answer about Islam?', 'The Quran cautions against following claims without knowledge. It is honest to say you are unsure and check a reliable source before answering.', '17:36'],
    ['How should I invite a friend to learn about Islam?', 'The Quran encourages wisdom, good advice and gracious discussion. A practical beginning is to listen carefully to what your friend is asking.', '16:125'],
    ['Does justice leave room for forgiveness?', 'The Quran recognizes a proportionate response to harm and honors those who forgive and reconcile. It also defends people who seek justice after being wronged.', '42:40 42:41'],
    ['Can good actions replace religious rituals?', 'The Quran describes righteousness as including belief, generosity, prayer, keeping promises and patience. It brings worship and treatment of others together.', '2:177'],
    ['What does Islam teach about caring for the earth?', 'The Quran warns against spreading corruption on earth and connects damage on land and sea with human actions.', '7:56 30:41']
]);
