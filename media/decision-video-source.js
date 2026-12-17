(() => {
  let pending;
  window.loadDecisionVideo = () => {
    if (!pending) {
      pending = fetch('./media/scheduling-decision.mp4')
        .then(response => {
          if (!response.ok) throw new Error(`Video request failed: ${response.status}`);
          return response.blob();
        })
        .then(blob => {
          if (!blob.size) throw new Error('Empty video');
          return URL.createObjectURL(blob);
        })
        .catch(error => {
          pending = undefined;
          throw error;
        });
    }
    return pending;
  };
})();
