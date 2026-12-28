/* 进阶词采用双向释义题。每组按动词、形容词、名词排列。 */
(function (root) {
  'use strict';
  function pack(id, title, rows) {
    const words = rows.trim().split('\n').map(row => {
      const [en, zh, phonetic, example, translation] = row.split('|');
      return { en, zh, ipa: '/' + phonetic + '/', example, translation };
    });
    return { id, title, words };
  }
  root.KartWords.packs.push(
    pack('campus', '校园进阶', `
borrow|借入|ˈbɑroʊ|May I borrow your ruler?|我能借用一下你的尺子吗？
explain|解释|ɪkˈspleɪn|Can you explain this rule to me?|你能给我解释一下这条规则吗？
compare|比较|kəmˈpɛr|Compare the two maps and find three differences.|比较这两幅地图，找出三处不同。
improve|提高|ɪmˈpruv|I read aloud to improve my pronunciation.|我通过朗读来提高发音水平。
describe|描述|dɪˈskraɪb|Describe your favorite place in three sentences.|用三句话描述你最喜欢的地方。
review|复习|rɪˈvju|Let's review the words we learned yesterday.|我们来复习一下昨天学的单词吧。
explore|探索|ɪkˈsplɔr|Our class will explore a cave on Friday.|我们班周五要去探索一个洞穴。
prepare|准备|prɪˈpɛr|We have a week to prepare for the debate.|我们有一周时间准备这场辩论。
curious|好奇的|ˈkjʊriəs|I'm curious about how birds find their way home.|我很好奇鸟儿是怎么找到回家的路的。
patient|有耐心的|ˈpeɪʃənt|Our coach is patient with beginners.|我们的教练对初学者很有耐心。
confident|自信的|ˈkɑnfədənt|I feel more confident after each practice session.|每次练习后，我都更自信了。
nervous|紧张的|ˈnɝvəs|I get nervous before a piano recital.|钢琴独奏会前我会紧张。
creative|有创意的|kriˈeɪtɪv|Mia found a creative way to reuse old boxes.|米娅想出了一个再利用旧纸箱的妙招。
familiar|熟悉的|fəˈmɪljɚ|This song sounds familiar.|这首歌听起来很熟悉。
absent|缺席的|ˈæbsənt|Three students were absent from class today.|今天有三名学生没来上课。
independent|独立的|ˌɪndɪˈpɛndənt|Living on campus made me more independent.|住校让我变得更加独立。
progress|进步|ˈprɑɡrɛs|You've made great progress in math.|你的数学进步很大。
knowledge|知识|ˈnɑlɪdʒ|The quiz tests our knowledge of history.|这次小测验考查我们的历史知识。
effort|努力|ˈɛfɚt|Learning a language takes time and effort.|学习一门语言需要时间和努力。
behavior|行为|bɪˈheɪvjɚ|We studied the behavior of ants in science class.|我们在科学课上研究了蚂蚁的行为。
scholarship|奖学金|ˈskɑlɚˌʃɪp|She won a scholarship to study music.|她获得了学习音乐的奖学金。
assignment|作业|əˈsaɪnmənt|Our first writing assignment is due on Monday.|我们的第一份写作作业要在周一交。
opportunity|机会|ˌɑpɚˈtunəti|The club gave me an opportunity to act on stage.|社团给了我上台表演的机会。
evidence|证据|ˈɛvədəns|What evidence supports your answer?|有什么证据能支持你的答案？`),
    pack('workplace', '职场进阶', `
allocate|分配|ˈæləˌkeɪt|We need to allocate more time to testing.|我们需要给测试分配更多时间。
negotiate|谈判|nɪˈɡoʊʃiˌeɪt|We'll negotiate with the supplier on Monday.|我们将在周一与供应商谈判。
approve|批准|əˈpruv|Only the director can approve this request.|只有主管能批准这项申请。
evaluate|评估|ɪˈvæljuˌeɪt|How do you evaluate the results of a campaign?|你们如何评估一次推广活动的效果？
postpone|推迟|poʊstˈpoʊn|Let's postpone the meeting until Thursday.|我们把会议推迟到周四吧。
recruit|招聘|rɪˈkrut|The company plans to recruit ten engineers.|公司计划招聘十名工程师。
streamline|简化流程|ˈstrimˌlaɪn|We want to streamline the hiring process.|我们想简化招聘流程。
collaborate|协作|kəˈlæbəˌreɪt|Designers and engineers collaborate on each project.|设计师和工程师在每个项目中都相互协作。
efficient|效率高的|ɪˈfɪʃənt|Is there a more efficient way to sort these files?|有没有效率更高的文件分类方法？
reliable|可靠的|rɪˈlaɪəbəl|We need a reliable delivery service.|我们需要可靠的配送服务。
urgent|紧急的|ˈɝdʒənt|I have an urgent message for your manager.|我有一条紧急消息要转达给你们经理。
flexible|灵活的|ˈflɛksəbəl|Our team has flexible working hours.|我们团队的工作时间很灵活。
confidential|机密的|ˌkɑnfəˈdɛnʃəl|Please keep the client list confidential.|请对客户名单保密。
feasible|可行的|ˈfizəbəl|Is it feasible to finish the project by June?|在六月前完成这个项目可行吗？
accurate|准确的|ˈækjərət|Please check that the figures are accurate.|请核实这些数字是否准确。
responsible|负有责任的|rɪˈspɑnsəbəl|Who is responsible for staff training?|谁负责员工培训？
deadline|截止日期|ˈdɛdˌlaɪn|The deadline for applications is May 10.|申请截止日期为五月十日。
budget|预算|ˈbʌdʒɪt|We finished the project under budget.|我们完成了项目，花费低于预算。
priority|优先事项|praɪˈɔrəti|Safety is our top priority.|安全是我们的首要任务。
revenue|营收|ˈrɛvəˌnu|Online sales account for half of our revenue.|线上销售占我们营收的一半。
feedback|反馈意见|ˈfidˌbæk|We use customer feedback to improve the app.|我们利用客户反馈来改进这款应用。
strategy|策略|ˈstrætədʒi|The team developed a new pricing strategy.|团队制定了新的定价策略。
performance|工作表现|pɚˈfɔrməns|My manager and I discussed my performance.|经理和我讨论了我的工作表现。
initiative|主动性|ɪˈnɪʃətɪv|She showed initiative by organizing a workshop.|她主动组织了一场研讨会。`)
  );
})(globalThis);
